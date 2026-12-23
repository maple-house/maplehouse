export const salesRules = `
CREATE OR REPLACE FUNCTION proforma_start() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE r requirements; cu customers; chk stock_checks; t record;
BEGIN
    SELECT * INTO r FROM requirements WHERE id = NEW.requirement_id FOR UPDATE;
    PERFORM need_owner(r.partner_id);
    IF r.status <> 'ready' THEN PERFORM fail('not_ready', 'Accept the stock check answers first'); END IF;
    IF (app_now() AT TIME ZONE 'Asia/Kolkata')::time >= '20:00' THEN
        PERFORM fail('too_late_today', 'Proformas can be made until 8 PM India time');
    END IF;
    SELECT * INTO chk FROM stock_checks WHERE id = NEW.stock_check_id AND requirement_id = r.id AND status = 'answered';
    IF NOT FOUND THEN PERFORM fail('bad_check', 'Use the answered stock check of this requirement'); END IF;
    IF NEW.stock_override_by IS NOT NULL THEN
        PERFORM need_admin();
        NEW.stock_override_by := coalesce(actor(), NEW.stock_override_by);
    ELSIF chk.accepted_at IS NULL OR app_now() > chk.valid_until THEN
        PERFORM fail('check_expired', 'The stock check answers have expired; check again');
    END IF;
    SELECT * INTO cu FROM customers WHERE id = r.customer_id;
    IF cu.mobile IS NULL OR cu.state_code IS NULL THEN
        PERFORM fail('customer_incomplete', 'The customer needs a mobile number and a state');
    END IF;
    SELECT * INTO t FROM requirement_totals(r.id);

    NEW.partner_id := r.partner_id;
    NEW.customer_id := cu.id;
    NEW.customer_copy := to_jsonb(cu) - ARRAY['id', 'partner_id', 'created_at', 'updated_at'];
    NEW.mrp_total := t.m;
    NEW.dealer_total := t.h;
    NEW.total_paise := t.total;
    NEW.status := 'open';
    NEW.expires_at := india_day_end(app_now());
    NEW.cancel_reason := NULL;
    NEW.extend_reason := NULL;
    RETURN NEW;
END $$;

CREATE OR REPLACE FUNCTION proforma_fill() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    INSERT INTO proforma_lines (proforma_id, line_no, variant_id, variant_copy, distributor_id, qty, mrp_paise,
                                dealer_paise, dlp_paise, price_paise, return_days, gst_bp, hsn)
    SELECT NEW.id, row_number() OVER (ORDER BY p.variant_id), p.variant_id, variant_copy(p.variant_id), p.distributor_id,
           p.qty, p.mrp, p.dealer, p.dlp, p.price, pv.return_days, pv.gst_bp, pv.hsn
    FROM requirement_prices(NEW.requirement_id) p
    JOIN product_variants pv ON pv.id = p.variant_id;
    UPDATE requirements SET status = 'locked' WHERE id = NEW.requirement_id;
    RETURN NULL;
END $$;

CREATE OR REPLACE FUNCTION proforma_rules() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE ch text[] := changed_cols(to_jsonb(OLD), to_jsonb(NEW));
BEGIN
    IF inside() THEN RETURN NEW; END IF; -- payments move the status
    IF OLD.status <> 'open' THEN PERFORM fail('frozen', 'Only an open proforma can change'); END IF;
    IF ch <@ ARRAY['status', 'cancel_reason'] AND NEW.status = 'cancelled' THEN
        PERFORM need_owner(OLD.partner_id);
        IF coalesce(btrim(NEW.cancel_reason), '') = '' THEN PERFORM fail('reason_needed', 'Give a reason to cancel'); END IF;
    ELSIF ch = ARRAY['status'] AND NEW.status = 'expired' THEN
        IF app_now() < OLD.expires_at THEN PERFORM fail('not_expired', 'The proforma has not expired yet'); END IF;
    ELSIF ch <@ ARRAY['expires_at', 'extend_reason'] AND 'expires_at' = ANY (ch) THEN
        PERFORM need_admin();
        IF NEW.expires_at <= OLD.expires_at OR coalesce(btrim(NEW.extend_reason), '') = '' THEN
            PERFORM fail('bad_extend', 'Extend to a later time and give a reason');
        END IF;
    ELSIF ch <@ ARRAY['stock_override_by', 'stock_override_reason'] AND OLD.stock_override_by IS NULL THEN
        PERFORM need_admin();
        NEW.stock_override_by := coalesce(actor(), NEW.stock_override_by);
    ELSE
        PERFORM fail('not_allowed', 'A proforma can only be cancelled, expired, extended or stock-overridden');
    END IF;
    RETURN NEW;
END $$;

CREATE OR REPLACE FUNCTION proforma_unlock() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    IF NEW.status IN ('cancelled', 'expired') AND OLD.status <> NEW.status THEN
        UPDATE requirements SET status = 'editable' WHERE id = NEW.requirement_id AND status = 'locked';
    END IF;
    RETURN NULL;
END $$;

CREATE OR REPLACE FUNCTION direct_rules() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE ch text[]; q direct_docs; cu customers;
BEGIN
    IF TG_OP = 'UPDATE' THEN
        ch := changed_cols(to_jsonb(OLD), to_jsonb(NEW));
        IF inside() AND ch <@ ARRAY['status'] THEN RETURN NEW; END IF; -- payments, sales and new versions move the status
    END IF;
    PERFORM need_admin();

    IF TG_OP = 'INSERT' THEN
        IF NEW.status <> 'draft' THEN PERFORM fail('draft_first', 'A new document starts as a draft'); END IF;
        NEW.created_by := coalesce(actor(), NEW.created_by);
        NEW.customer_copy := NULL;
        NEW.total_paise := NULL;
        NEW.fixed_at := NULL;
        IF NEW.quotation_id IS NOT NULL THEN
            SELECT * INTO q FROM direct_docs WHERE id = NEW.quotation_id;
            IF NEW.kind <> 'sale' OR q.kind <> 'quotation' OR q.status <> 'sent' OR app_now() >= q.expires_at
               OR q.customer_id <> NEW.customer_id THEN
                PERFORM fail('bad_quotation', 'A sale comes only from a sent, unexpired quotation of the same customer');
            END IF;
        END IF;
        IF NEW.revises IS NOT NULL THEN
            SELECT * INTO q FROM direct_docs WHERE id = NEW.revises;
            IF NEW.kind <> 'quotation' OR q.kind <> 'quotation' OR q.status NOT IN ('sent', 'expired')
               OR q.customer_id <> NEW.customer_id THEN
                PERFORM fail('bad_revision', 'A new version revises a sent or expired quotation of the same customer');
            END IF;
        END IF;
        RETURN NEW;
    END IF;

    IF ch && ARRAY['kind', 'created_by', 'revises', 'quotation_id'] THEN
        PERFORM fail('fixed', 'Kind, creator and source cannot change');
    END IF;
    IF OLD.status <> 'draft' THEN
        IF NOT ch <@ ARRAY['status'] OR NOT (
               (NEW.status = 'cancelled' AND OLD.status IN ('sent', 'ready'))
            OR (NEW.status = 'expired' AND OLD.status = 'sent' AND app_now() >= OLD.expires_at)) THEN
            PERFORM fail('frozen', 'A sent or ready document can only be cancelled or expire');
        END IF;
        RETURN NEW;
    END IF;
    IF NEW.status IN ('draft', 'cancelled') THEN RETURN NEW; END IF;
    IF NOT ((NEW.kind = 'quotation' AND NEW.status = 'sent') OR (NEW.kind = 'sale' AND NEW.status = 'ready')) THEN
        PERFORM fail('bad_status', 'A draft quotation is sent; a draft sale is made ready');
    END IF;

    -- Send / ready: check and copy prices.
    SELECT * INTO cu FROM customers WHERE id = NEW.customer_id;
    IF cu.state_code IS NULL THEN PERFORM fail('customer_incomplete', 'The customer needs a state'); END IF;
    IF NEW.kind = 'sale' AND coalesce(btrim(NEW.stock_note), '') = '' THEN
        PERFORM fail('stock_note', 'Note how the stock was checked');
    END IF;
    IF NEW.kind = 'quotation' THEN
        IF NEW.expires_at IS NULL THEN PERFORM fail('expiry_needed', 'Pick the last valid day'); END IF;
        NEW.expires_at := india_day_end(NEW.expires_at); -- valid through midnight India of that day
        IF NEW.expires_at <= app_now() THEN PERFORM fail('expiry_past', 'The last valid day is in the past'); END IF;
    END IF;
    IF EXISTS (SELECT 1 FROM direct_lines dl
               JOIN product_variants pv ON pv.id = dl.variant_id
               LEFT JOIN distributor_rates_dlp r ON r.variant_id = dl.variant_id AND r.distributor_id = dl.distributor_id
               WHERE dl.doc_id = NEW.id AND (pv.status <> 'active' OR r.archived_at IS NOT NULL)) THEN
        PERFORM fail('item_unavailable', 'An item is not active or its distributor rate is archived');
    END IF;
    UPDATE direct_lines dl
       SET mrp_paise = pv.mrp_paise, dlp_paise = r.dlp_paise, variant_copy = variant_copy(dl.variant_id),
           return_days = pv.return_days, gst_bp = pv.gst_bp, hsn = pv.hsn
      FROM product_variants pv, distributor_rates_dlp r
     WHERE dl.doc_id = NEW.id AND pv.id = dl.variant_id AND r.variant_id = dl.variant_id AND r.distributor_id = dl.distributor_id;
    IF NOT FOUND THEN PERFORM fail('no_lines', 'Add items first'); END IF;
    NEW.total_paise := (SELECT sum(qty * price_paise) FROM direct_lines WHERE doc_id = NEW.id);
    NEW.customer_copy := to_jsonb(cu) - ARRAY['id', 'partner_id', 'created_at', 'updated_at'];
    NEW.fixed_at := app_now();
    RETURN NEW;
END $$;

CREATE OR REPLACE FUNCTION direct_after() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    IF TG_OP = 'INSERT' AND coalesce(NEW.quotation_id, NEW.revises) IS NOT NULL THEN
        INSERT INTO direct_lines (doc_id, line_no, variant_id, distributor_id, qty, price_paise)
        SELECT NEW.id, line_no, variant_id, distributor_id, qty, price_paise
        FROM direct_lines WHERE doc_id = coalesce(NEW.quotation_id, NEW.revises);
        IF NEW.quotation_id IS NOT NULL THEN
            UPDATE direct_docs SET status = 'accepted' WHERE id = NEW.quotation_id;
        END IF;
    ELSIF TG_OP = 'UPDATE' AND OLD.status = 'draft' AND NEW.status = 'sent' AND NEW.revises IS NOT NULL THEN
        UPDATE direct_docs SET status = 'replaced' WHERE id = NEW.revises AND status IN ('sent', 'expired');
        ELSIF TG_OP = 'UPDATE' AND NEW.status = 'cancelled' AND OLD.status <> 'cancelled' AND NEW.quotation_id IS NOT NULL THEN
        -- The quotation can be sold again, unless a newer version was sent meanwhile.
        UPDATE direct_docs q SET status = 'sent' WHERE q.id = NEW.quotation_id AND q.status = 'accepted'
           AND NOT EXISTS (SELECT 1 FROM direct_docs n WHERE n.revises = q.id AND n.status NOT IN ('draft', 'cancelled'));
    END IF;
    RETURN NULL;
END $$;

CREATE OR REPLACE FUNCTION direct_line_rules() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE d uuid;
BEGIN
    IF TG_OP = 'DELETE' THEN d := OLD.doc_id; ELSE d := NEW.doc_id; END IF;
    IF NOT inside() THEN
        PERFORM need_admin();
        IF NOT EXISTS (SELECT 1 FROM direct_docs WHERE id = d AND status = 'draft') THEN
            PERFORM fail('not_draft', 'Lines change only while the document is a draft');
        END IF;
        IF TG_OP = 'UPDATE' THEN
            IF NEW.doc_id <> OLD.doc_id THEN PERFORM fail('fixed', 'A line cannot move to another document'); END IF;
        END IF;
        IF TG_OP <> 'DELETE' THEN
            -- Copied when the document is sent or made ready.
            NEW.mrp_paise := NULL; NEW.dlp_paise := NULL; NEW.variant_copy := NULL;
            NEW.return_days := NULL; NEW.gst_bp := NULL; NEW.hsn := NULL;
        END IF;
    END IF;
    IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
    RETURN NEW;
END $$;

CREATE OR REPLACE FUNCTION payment_start() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE pf proformas; d direct_docs; total bigint;
BEGIN
    IF NEW.proforma_id IS NOT NULL THEN
        SELECT * INTO pf FROM proformas WHERE id = NEW.proforma_id FOR UPDATE;
        total := pf.total_paise;
        IF NEW.method = 'cash' THEN PERFORM cash_limit(pf.customer_id, NEW.amount_paise); END IF;
        PERFORM need_owner(pf.partner_id);
        IF pf.status NOT IN ('open', 'expired') THEN
            PERFORM fail('proforma_closed', 'This proforma is not open for payment');
        END IF;
        IF pf.status = 'expired' OR app_now() >= pf.expires_at THEN
            PERFORM 1 FROM requirements WHERE id = pf.requirement_id AND status NOT IN ('in_review', 'ordered', 'closed') FOR UPDATE;
            IF NOT FOUND OR EXISTS (SELECT 1 FROM proformas WHERE requirement_id = pf.requirement_id AND id <> pf.id
                                    AND status IN ('open', 'payment_marked', 'in_review')) THEN
                PERFORM fail('requirement_moved_on', 'This requirement is finished or has a newer proforma');
            END IF;
            NEW.review_reason := coalesce(NEW.review_reason, 'Paid after the proforma expired');
        END IF;
    ELSE
        SELECT * INTO d FROM direct_docs WHERE id = NEW.direct_id FOR UPDATE;
        total := d.total_paise;
        IF NEW.method = 'cash' THEN PERFORM cash_limit(d.customer_id, NEW.amount_paise); END IF;
        PERFORM need_admin();
        IF d.kind <> 'sale' OR d.status <> 'ready' THEN PERFORM fail('sale_not_ready', 'Only a ready direct sale takes payment'); END IF;
    END IF;

    NEW.marked_by := coalesce(actor(), NEW.marked_by);
    NEW.marked_at := app_now();
    NEW.decided_by := NULL;
    NEW.decided_at := NULL;
    NEW.decision_reason := NULL;
    IF NEW.amount_paise <> total AND NEW.review_reason IS NULL THEN
        NEW.review_reason := 'Amount differs from the total';
    END IF;
    NEW.status := CASE WHEN NEW.review_reason IS NULL THEN 'marked' ELSE 'review' END;

    IF pf.id IS NOT NULL THEN
        UPDATE proformas SET status = CASE NEW.status WHEN 'review' THEN 'in_review' ELSE 'payment_marked' END WHERE id = pf.id;
        IF NEW.status = 'review' THEN UPDATE requirements SET status = 'in_review' WHERE id = pf.requirement_id; END IF;
    ELSE
        UPDATE direct_docs SET status = CASE NEW.status WHEN 'review' THEN 'in_review' ELSE 'payment_marked' END WHERE id = d.id;
    END IF;
    RETURN NEW;
END $$;

CREATE OR REPLACE FUNCTION payment_rules() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE ch text[] := changed_cols(to_jsonb(OLD), to_jsonb(NEW)); total bigint;
BEGIN
    PERFORM need_admin();
    IF NOT ch <@ ARRAY['status', 'review_reason', 'decided_by', 'decided_at', 'decision_reason', 'reference', 'receipt_file_id'] THEN
        PERFORM fail('fixed', 'Amount, method and document of a payment cannot change');
    END IF;
    IF OLD.status IN ('verified', 'closed') THEN PERFORM fail('decided', 'This payment is already decided'); END IF;
    IF NEW.status = OLD.status THEN RETURN NEW; END IF;

    IF NEW.status = 'verified' THEN
        total := coalesce((SELECT total_paise FROM proformas WHERE id = NEW.proforma_id),
                          (SELECT total_paise FROM direct_docs WHERE id = NEW.direct_id));
        IF NEW.amount_paise <> total THEN PERFORM fail('not_full', 'Only the full amount can be verified'); END IF;
        IF OLD.status = 'review' AND coalesce(btrim(NEW.decision_reason), '') = '' THEN
        PERFORM fail('reason_needed', 'Give a reason for the review decision');
        END IF;
    ELSIF NEW.status = 'closed' THEN
        IF coalesce(btrim(NEW.decision_reason), '') = '' THEN PERFORM fail('reason_needed', 'Give a reason to close'); END IF;
    ELSIF NEW.status = 'review' THEN
        IF coalesce(btrim(NEW.review_reason), '') = '' THEN PERFORM fail('reason_needed', 'Give a reason for review'); END IF;
    ELSE
        PERFORM fail('bad_status', 'A payment can go to review, verified or closed');
    END IF;
    IF NEW.status IN ('verified', 'closed') THEN
        NEW.decided_by := coalesce(actor(), NEW.decided_by);
        NEW.decided_at := app_now();
    END IF;
    RETURN NEW;
END $$;

-- verified: order + invoice, frees the slot. Closed from review: the document closes too. Closed from marked: it waits again.
CREATE OR REPLACE FUNCTION payment_after() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE pf proformas; d direct_docs; o uuid; was_review boolean := OLD.status = 'review';
BEGIN
    IF NEW.status = OLD.status THEN RETURN NULL; END IF;
    IF NEW.proforma_id IS NOT NULL THEN
        SELECT * INTO pf FROM proformas WHERE id = NEW.proforma_id;
    ELSE
        SELECT * INTO d FROM direct_docs WHERE id = NEW.direct_id;
    END IF;

    IF NEW.status = 'verified' THEN
        IF pf.id IS NOT NULL THEN
            INSERT INTO orders (proforma_id, requirement_id, payment_id, partner_id, customer_id, total_paise, dealer_total, confirmed_at)
            VALUES (pf.id, pf.requirement_id, NEW.id, pf.partner_id, pf.customer_id, pf.total_paise, pf.dealer_total, app_now())
            RETURNING id INTO o;
            INSERT INTO order_lines (order_id, line_no, variant_id, distributor_id, qty, return_days, paid_paise, margin_paise)
            SELECT o, line_no, variant_id, distributor_id, qty, return_days, qty * price_paise, qty * (price_paise - dealer_paise)
            FROM proforma_lines WHERE proforma_id = pf.id;
            UPDATE proformas SET status = 'paid' WHERE id = pf.id;
            UPDATE requirements SET status = 'ordered' WHERE id = pf.requirement_id;
        ELSE
            INSERT INTO orders (direct_id, payment_id, customer_id, total_paise, dealer_total, confirmed_at)
            VALUES (d.id, NEW.id, d.customer_id, d.total_paise, d.total_paise, app_now())
            RETURNING id INTO o;
            INSERT INTO order_lines (order_id, line_no, variant_id, distributor_id, qty, return_days, paid_paise, margin_paise)
            SELECT o, line_no, variant_id, distributor_id, qty, return_days, qty * price_paise, 0
            FROM direct_lines WHERE doc_id = d.id;
            UPDATE direct_docs SET status = 'paid' WHERE id = d.id;
        END IF;
        PERFORM make_invoice(o);
    ELSIF pf.id IS NOT NULL THEN
        UPDATE proformas SET status = CASE WHEN NEW.status = 'review' THEN 'in_review' WHEN was_review THEN 'closed' ELSE 'open' END WHERE id = pf.id;
        UPDATE requirements SET status = CASE WHEN NEW.status = 'review' THEN 'in_review' WHEN was_review THEN 'closed' ELSE 'locked' END WHERE id = pf.requirement_id;
    ELSE
        UPDATE direct_docs SET status = CASE WHEN NEW.status = 'review' THEN 'in_review' WHEN was_review THEN 'closed' ELSE 'ready' END WHERE id = d.id;
    END IF;
    RETURN NULL;
END $$;
`;
