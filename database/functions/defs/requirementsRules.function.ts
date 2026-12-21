export const requirementsRules = `
CREATE OR REPLACE FUNCTION requirements_rules() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        PERFORM need_owner(NEW.partner_id);
        IF NEW.status <> 'editable' THEN PERFORM fail('editable_first', 'A requirement starts as editable'); END IF;
    ELSE
        IF NEW.partner_id <> OLD.partner_id THEN PERFORM fail('fixed', 'A requirement cannot move to another Partner'); END IF;
        IF inside() THEN RETURN NEW; END IF;
        PERFORM need_owner(OLD.partner_id);
        IF OLD.status IN ('locked', 'in_review', 'ordered', 'closed') THEN
            PERFORM fail('frozen', 'This requirement can no longer change');
        END IF;
        IF NEW.status <> OLD.status AND NEW.status NOT IN ('editable', 'closed') THEN
            PERFORM fail('bad_status', 'A requirement can only go back to editing or be closed');
        END IF;
    END IF;
    IF NEW.customer_id IS NOT NULL
       AND NOT EXISTS (SELECT 1 FROM customers WHERE id = NEW.customer_id AND partner_id = NEW.partner_id) THEN
        PERFORM fail('not_your_customer', 'Pick one of your own customers');
    END IF;
    RETURN NEW;
END $$;

-- Going back to editing, or closing, voids the live stock check.
CREATE OR REPLACE FUNCTION requirements_void() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    IF NEW.status IS DISTINCT FROM OLD.status AND NEW.status IN ('editable', 'closed') THEN
        UPDATE stock_checks SET status = 'void' WHERE requirement_id = NEW.id AND status <> 'void';
    END IF;
    RETURN NULL;
END $$;

CREATE OR REPLACE FUNCTION requirement_items_rules() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE r requirements; ch text[];
BEGIN
    IF TG_OP = 'DELETE' THEN
        SELECT * INTO r FROM requirements WHERE id = OLD.requirement_id;
    ELSE
        SELECT * INTO r FROM requirements WHERE id = NEW.requirement_id;
    END IF;
    IF TG_OP = 'UPDATE' THEN
        ch := changed_cols(to_jsonb(OLD), to_jsonb(NEW));
        IF 'requirement_id' = ANY (ch) THEN PERFORM fail('fixed', 'An item cannot move to another requirement'); END IF;
    END IF;
    IF NOT inside() THEN PERFORM need_owner(r.partner_id); END IF;

    IF TG_OP = 'UPDATE' AND ch <@ ARRAY['price_paise', 'soft_ok_price', 'soft_ok_floor'] THEN
        IF r.status NOT IN ('editable', 'ready') THEN
            PERFORM fail('not_editable', 'Prices change only while the requirement is editable or ready');
        END IF;
    ELSIF r.status <> 'editable' THEN
        PERFORM fail('not_editable', 'Items and quantities change only while the requirement is editable');
    END IF;
    IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;

    IF (TG_OP = 'INSERT' OR 'variant_id' = ANY (ch)) AND NOT EXISTS (
        SELECT 1 FROM product_variants pv
        JOIN price_sheet_assignments a ON a.partner_id = r.partner_id AND a.ended_at IS NULL
        JOIN price_sheet_versions v ON v.sheet_id = a.sheet_id AND v.status = 'published'
        JOIN price_sheet_items i ON i.version_id = v.id AND i.variant_id = pv.id AND NOT i.excluded
        WHERE pv.id = NEW.variant_id AND pv.status = 'active'
    ) THEN
        PERFORM fail('not_in_sheet', 'This item is not active or not in your price sheet');
    END IF;
    RETURN NEW;
END $$;

CREATE OR REPLACE FUNCTION requirement_items_price() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    IF NEW.price_paise IS NOT NULL AND check_price(NEW.requirement_id, NEW.variant_id, NEW.price_paise) = 'blocked' THEN
        PERFORM fail('price_out_of_range', 'The price must be between the dealer price and MRP');
    END IF;
    RETURN NULL;
END $$;

CREATE OR REPLACE FUNCTION override_rules() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE r requirements;
BEGIN
    PERFORM need_admin();
    IF TG_OP = 'DELETE' THEN
        SELECT * INTO r FROM requirements WHERE id = OLD.requirement_id;
    ELSE
        SELECT * INTO r FROM requirements WHERE id = NEW.requirement_id;
    END IF;
    IF r.status NOT IN ('editable', 'checking', 'ready') THEN
        PERFORM fail('too_late', 'Dealer price overrides change only before the proforma');
    END IF;
    IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
    IF NOT EXISTS (SELECT 1 FROM requirement_items WHERE requirement_id = NEW.requirement_id AND variant_id = NEW.variant_id) THEN
        PERFORM fail('no_item', 'The requirement does not have this item');
    END IF;
    IF NOT EXISTS (SELECT 1 FROM distributor_rates_dlp
                   WHERE variant_id = NEW.variant_id AND distributor_id = NEW.distributor_id
                     AND archived_at IS NULL AND dlp_paise <= NEW.dealer_paise) THEN
        PERFORM fail('below_dlp', 'The dealer price cannot be below the DLP of that distributor');
    END IF;
    RETURN NEW;
END $$;

CREATE OR REPLACE FUNCTION checks_start() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE r requirements;
BEGIN
    SELECT * INTO r FROM requirements WHERE id = NEW.requirement_id FOR UPDATE;
    PERFORM need_owner(r.partner_id);
    IF r.status <> 'editable' THEN PERFORM fail('not_editable', 'A stock check starts from an editable requirement'); END IF;
    PERFORM requirement_totals(r.id);
    IF EXISTS (SELECT 1 FROM stock_checks WHERE requirement_id = r.id AND started_at > app_now() - interval '20 minutes') THEN
        PERFORM fail('too_soon', 'Wait 20 minutes between stock checks');
    END IF;
    NEW.status := 'waiting';
    NEW.started_at := app_now();
    NEW.answered_at := NULL;
    NEW.valid_until := NULL;
    NEW.accepted_at := NULL;
    RETURN NEW;
END $$;

CREATE OR REPLACE FUNCTION checks_fill() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    INSERT INTO stock_check_lines (check_id, variant_id, distributor_id, requested_qty, asked_at)
    SELECT NEW.id, p.variant_id, p.distributor_id, p.qty, app_now() FROM requirement_prices(NEW.requirement_id) p;
    UPDATE requirements SET status = 'checking' WHERE id = NEW.requirement_id;
    RETURN NULL;
END $$;

-- The app changes only accepted_at (the Partner accepts every answer); the rest is moved by line triggers.
CREATE OR REPLACE FUNCTION checks_rules() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE r requirements;
BEGIN
    IF NEW.requirement_id <> OLD.requirement_id THEN PERFORM fail('fixed', 'A stock check cannot move'); END IF;
    IF inside() THEN RETURN NEW; END IF;
    IF NEW.accepted_at IS NULL OR NOT changed_cols(to_jsonb(OLD), to_jsonb(NEW)) <@ ARRAY['accepted_at'] THEN
        PERFORM fail('not_allowed', 'Only accepting the answers changes a stock check');
    END IF;
    SELECT * INTO r FROM requirements WHERE id = NEW.requirement_id;
    PERFORM need_owner(r.partner_id);
    IF OLD.status <> 'answered' OR app_now() > OLD.valid_until THEN
        PERFORM fail('not_answered', 'Every item must be answered and the answers still valid');
    END IF;
    IF EXISTS (SELECT 1 FROM stock_check_lines WHERE check_id = NEW.id AND accepted_qty IS NULL) THEN
        PERFORM fail('pick_qty', 'Pick a quantity for every item');
    END IF;
    NEW.accepted_at := app_now();
    UPDATE requirements SET status = 'ready' WHERE id = NEW.requirement_id AND status = 'checking';
    RETURN NEW;
END $$;

CREATE OR REPLACE FUNCTION check_lines_rules() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE ch text[] := changed_cols(to_jsonb(OLD), to_jsonb(NEW)); c stock_checks; r requirements;
BEGIN
    IF NOT ch <@ ARRAY['distributor_id', 'available_qty', 'expected_on', 'comment', 'answered_by', 'answered_at', 'accepted_qty'] THEN
        PERFORM fail('fixed', 'Only answers and accepted quantities can change');
    END IF;
    IF inside() THEN RETURN NEW; END IF;
    SELECT * INTO c FROM stock_checks WHERE id = NEW.check_id;
    IF c.status = 'void' THEN PERFORM fail('void', 'This stock check is void'); END IF;

    IF ch && ARRAY['distributor_id', 'available_qty', 'expected_on', 'comment'] THEN
        PERFORM need_admin();
        IF 'distributor_id' = ANY (ch) THEN
            IF OLD.available_qty IS NULL OR OLD.available_qty >= OLD.requested_qty THEN
                PERFORM fail('not_short', 'Switch the distributor only when stock is short');
            END IF;
            IF NOT EXISTS (SELECT 1 FROM distributor_rates_dlp
                           WHERE variant_id = NEW.variant_id AND distributor_id = NEW.distributor_id AND archived_at IS NULL) THEN
                PERFORM fail('no_dlp', 'That distributor has no DLP for this item');
            END IF;
            NEW.available_qty := NULL;
            NEW.expected_on := NULL;
            NEW.answered_by := NULL;
            NEW.answered_at := NULL;
        ELSE
            NEW.answered_by := actor();
            NEW.answered_at := app_now();
        END IF;
        NEW.accepted_qty := NULL;
    ELSIF 'accepted_qty' = ANY (ch) THEN
        SELECT * INTO r FROM requirements WHERE id = c.requirement_id;
        PERFORM need_owner(r.partner_id);
        IF c.status <> 'answered' THEN PERFORM fail('not_answered', 'Pick quantities once every item is answered'); END IF;
        IF NEW.accepted_qty > NEW.available_qty THEN PERFORM fail('too_many', 'Accept at most the available quantity'); END IF;
    END IF;
    RETURN NEW;
END $$;

-- The last answer starts the 30 minutes; any change needs a new acceptance; a new distributor waits again.
CREATE OR REPLACE FUNCTION check_lines_after() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE waiting boolean; last_at timestamptz;
BEGIN
    SELECT bool_or(available_qty IS NULL), max(answered_at) INTO waiting, last_at
    FROM stock_check_lines WHERE check_id = NEW.check_id;
    UPDATE stock_checks
       SET status = CASE WHEN waiting THEN 'waiting' ELSE 'answered' END,
           answered_at = CASE WHEN waiting THEN NULL ELSE last_at END,
           valid_until = CASE WHEN waiting THEN NULL ELSE last_at + interval '30 minutes' END,
           accepted_at = NULL
     WHERE id = NEW.check_id AND status <> 'void';
    UPDATE requirements r SET status = 'checking'
      FROM stock_checks c
     WHERE c.id = NEW.check_id AND r.id = c.requirement_id AND r.status = 'ready';
    RETURN NULL;
END $$;
`;
