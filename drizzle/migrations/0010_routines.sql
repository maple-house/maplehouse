CREATE OR REPLACE FUNCTION limit_partner_bank_accounts() RETURNS trigger AS $$
        BEGIN
            PERFORM 1 FROM partners WHERE id = NEW.partner_id FOR UPDATE;

            IF (SELECT count(*) FROM partner_bank_accounts
                WHERE partner_id = NEW.partner_id AND id IS DISTINCT FROM NEW.id AND status IN ('pending', 'approved')) >= 3
            THEN RAISE EXCEPTION 'partner % already has 3 bank accounts', NEW.partner_id
                USING ERRCODE = 'check_violation';
            END IF;

            RETURN NEW;
        END;
    $$ LANGUAGE plpgsql;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION app_now() RETURNS timestamptz LANGUAGE sql STABLE AS $$ SELECT now() $$;

CREATE OR REPLACE FUNCTION actor() RETURNS uuid LANGUAGE sql STABLE AS $$
    SELECT nullif(current_setting('app.user_id', true), '')::uuid
$$;

CREATE OR REPLACE FUNCTION why() RETURNS text LANGUAGE sql STABLE AS $$
    SELECT left(nullif(btrim(current_setting('app.reason', true)), ''), 500)
$$;

-- Stops the change. The app reads the code from the error DETAIL.
CREATE OR REPLACE FUNCTION fail(code text, msg text) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
    RAISE EXCEPTION USING MESSAGE = msg, DETAIL = code, ERRCODE = 'P0001';
END $$;

CREATE OR REPLACE FUNCTION from_app() RETURNS boolean LANGUAGE sql STABLE AS $$
    SELECT session_user = 'maple_app'
$$;

-- True when another trigger made this change (a row the database writes itself).
CREATE OR REPLACE FUNCTION inside() RETURNS boolean LANGUAGE sql STABLE AS $$
    SELECT pg_trigger_depth() > 1
$$;

CREATE OR REPLACE FUNCTION is_admin() RETURNS boolean LANGUAGE sql STABLE AS $$
    SELECT EXISTS (SELECT 1 FROM accounts WHERE id = actor() AND role = 'admin' AND status = 'active')
$$;

CREATE OR REPLACE FUNCTION need_admin() RETURNS void LANGUAGE plpgsql AS $$
BEGIN
    IF from_app() AND NOT is_admin() THEN
        PERFORM fail('admin_only', 'Only an active Admin can do this');
    END IF;
END $$;

-- The owning Partner (active, PIN not locked), or an Admin who gave a reason.
CREATE OR REPLACE FUNCTION need_owner(p uuid) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
    IF NOT from_app() OR (is_admin() AND why() IS NOT NULL) THEN RETURN; END IF;
    IF p IS NOT NULL AND actor() = p AND EXISTS (
        SELECT 1 FROM accounts a JOIN partners pa ON pa.id = a.id
        WHERE a.id = p AND a.status = 'active' AND pa.pin_locked_at IS NULL
    ) THEN RETURN; END IF;
    PERFORM fail('owner_only', 'Only the owning Partner, or an Admin with a reason, can do this');
END $$;

-- Columns whose value differs between two rows (updated_at ignored).
CREATE OR REPLACE FUNCTION changed_cols(a jsonb, b jsonb) RETURNS text[] LANGUAGE sql IMMUTABLE AS $$
    SELECT coalesce(array_agg(key), '{}') FROM jsonb_each(b) WHERE value IS DISTINCT FROM a -> key AND key <> 'updated_at'
$$;

-- The next midnight in India after t.
CREATE OR REPLACE FUNCTION india_day_end(t timestamptz) RETURNS timestamptz LANGUAGE sql STABLE AS $$
    SELECT ((t AT TIME ZONE 'Asia/Kolkata')::date + 1)::timestamp AT TIME ZONE 'Asia/Kolkata'
$$;

-- Product details copied onto proforma, quotation and invoice lines.
CREATE OR REPLACE FUNCTION variant_copy(v bigint) RETURNS jsonb LANGUAGE sql STABLE AS $$
    SELECT jsonb_build_object(
        'variant_id', pv.id, 'product_id', p.id, 'kind', k.kind, 'brand_name', p.brand_name,
        'product_name', p.name, 'product_code', p.code, 'internal_sku', pv.internal_sku,
        'external_sku', pv.external_sku, 'selling_unit', pv.selling_unit)
    FROM product_variants pv
    JOIN products p ON p.id = pv.product_id
    JOIN product_kinds k ON k.id = p.kind_id
    WHERE pv.id = v
$$;

-- Splits a GST-inclusive amount. Same state: CGST = half rounded down, SGST = the rest. Other state: all IGST.
CREATE OR REPLACE FUNCTION gst_parts(amount bigint, rate_bp integer, same_state boolean,
    OUT taxable bigint, OUT gst bigint, OUT cgst bigint, OUT sgst bigint, OUT igst bigint)
LANGUAGE sql IMMUTABLE AS $$
    SELECT t, $1 - t,
           CASE WHEN $3 THEN ($1 - t) / 2 ELSE 0 END,
           CASE WHEN $3 THEN ($1 - t) - ($1 - t) / 2 ELSE 0 END,
           CASE WHEN $3 THEN 0 ELSE $1 - t END
    FROM (SELECT round($1 * 10000.0 / (10000 + $2))::bigint AS t) x
$$;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION touch() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN NEW.created_at := app_now(); ELSE NEW.created_at := OLD.created_at; END IF;
    NEW.updated_at := app_now();
    RETURN NEW;
END $$;

-- Owner rights: the app cannot write history itself. Secrets are left out.
CREATE OR REPLACE FUNCTION write_history() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
    secret constant text[] := ARRAY['password_hash', 'pin_hash', 'holder_name', 'account_number', 'ifsc', 'bank_name'];
    b jsonb;
    a jsonb;
BEGIN
    IF TG_OP <> 'INSERT' THEN b := to_jsonb(OLD) - secret; END IF;
    IF TG_OP <> 'DELETE' THEN a := to_jsonb(NEW) - secret; END IF;
    IF TG_OP = 'UPDATE' AND changed_cols(b, a) = '{}' THEN RETURN NULL; END IF;
    INSERT INTO history (at, actor_id, acting_for, reason, db_user, table_name, action, before, after)
    VALUES (app_now(), actor(), nullif(current_setting('app.acting_for', true), '')::uuid, why(),
            session_user, TG_TABLE_NAME, lower(TG_OP), b, a);
    RETURN NULL;
END $$;

CREATE OR REPLACE FUNCTION no_change() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    PERFORM fail('no_change', format('%s on %s is not allowed', TG_OP, TG_TABLE_NAME));
    RETURN NULL;
END $$;

-- History is never edited. The owner may delete finished months with SET LOCAL app.archiving = 'yes'.
CREATE OR REPLACE FUNCTION history_guard() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    IF TG_OP = 'DELETE' AND NOT from_app() AND current_setting('app.archiving', true) = 'yes'
       AND OLD.at < date_trunc('month', app_now()) THEN
        RETURN OLD;
    END IF;
    PERFORM fail('no_change', 'History cannot be changed');
    RETURN NULL;
END $$;

CREATE OR REPLACE FUNCTION need_inside() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    IF NOT inside() THEN
        PERFORM fail('inside_only', format('Rows in %s are made by the database only', TG_TABLE_NAME));
    END IF;
    RETURN NEW;
END $$;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION requirement_prices(c uuid)
RETURNS TABLE (variant_id bigint, qty integer, distributor_id bigint, mrp bigint, dealer bigint, dlp bigint, price bigint)
LANGUAGE sql STABLE AS $$
    WITH ver AS (
        SELECT v.id FROM requirements r
        JOIN price_sheet_assignments a ON a.partner_id = r.partner_id AND a.ended_at IS NULL
        JOIN price_sheet_versions v ON v.sheet_id = a.sheet_id AND v.status = 'published'
        WHERE r.id = c
    ), chk AS (
        SELECT id FROM stock_checks WHERE requirement_id = c AND status <> 'void'
    )
    SELECT ri.variant_id,
           coalesce(l.accepted_qty, ri.qty),
           d.id,
           pv.mrp_paise,
           CASE WHEN o.distributor_id = d.id THEN o.dealer_paise ELSE i.dlp_paise + i.markup_paise END,
           CASE WHEN d.id = i.distributor_id THEN i.dlp_paise ELSE rate.dlp_paise END,
           ri.price_paise
    FROM requirement_items ri
    JOIN product_variants pv ON pv.id = ri.variant_id
    LEFT JOIN price_sheet_items i ON i.version_id = (SELECT id FROM ver) AND i.variant_id = ri.variant_id AND NOT i.excluded
    LEFT JOIN requirement_line_overrides o ON o.requirement_id = c AND o.variant_id = ri.variant_id
    LEFT JOIN stock_check_lines l ON l.check_id = (SELECT id FROM chk) AND l.variant_id = ri.variant_id
    CROSS JOIN LATERAL (SELECT coalesce(l.distributor_id, o.distributor_id, i.distributor_id) AS id) d
    LEFT JOIN distributor_rates_dlp rate ON rate.variant_id = ri.variant_id AND rate.distributor_id = d.id
    WHERE ri.requirement_id = c AND coalesce(l.accepted_qty, ri.qty) > 0
$$;

CREATE OR REPLACE FUNCTION requirement_lines(c uuid)
RETURNS TABLE (variant_id bigint, qty integer, distributor_id bigint, mrp bigint, dealer bigint, dlp bigint, price bigint,
               soft bigint, soft_ok boolean)
LANGUAGE sql STABLE AS $$
    SELECT p.*, s.soft, coalesce(ri.soft_ok_price = p.price AND ri.soft_ok_floor = s.soft, false)
    FROM requirement_prices(c) p
    JOIN requirement_items ri ON ri.requirement_id = c AND ri.variant_id = p.variant_id
    JOIN requirements r ON r.id = c
    JOIN partners pa ON pa.id = r.partner_id
    CROSS JOIN LATERAL (
        SELECT p.dealer + ceil((p.mrp - p.dealer) * coalesce(r.target_bp, pa.default_target_bp, 0) / 10000.0)::bigint AS soft
    ) s
$$;

CREATE OR REPLACE FUNCTION price_update_needed(c uuid) RETURNS boolean LANGUAGE sql STABLE AS $$
    SELECT EXISTS (SELECT 1 FROM requirement_prices(c) WHERE dlp > dealer)
$$;

CREATE OR REPLACE FUNCTION requirement_totals(c uuid, OUT m bigint, OUT h bigint, OUT total bigint)
LANGUAGE plpgsql STABLE AS $$
DECLARE bad bigint;
BEGIN
    SELECT l.variant_id INTO bad FROM requirement_lines(c) l
    WHERE l.price IS NULL OR l.dealer IS NULL OR l.mrp IS NULL OR l.dlp IS NULL
       OR l.dlp > l.dealer OR l.price < l.dealer OR l.price > l.mrp OR (l.price < l.soft AND NOT l.soft_ok)
    LIMIT 1;
    IF FOUND THEN PERFORM fail('bad_price', format('Item %s needs a valid, confirmed price', bad)); END IF;
    SELECT sum(l.qty * l.mrp), sum(l.qty * l.dealer), sum(l.qty * l.price) INTO m, h, total FROM requirement_lines(c) l;
    IF total IS NULL THEN PERFORM fail('no_items', 'The requirement has no items'); END IF;
END $$;

CREATE OR REPLACE FUNCTION requirement_earnings(c uuid, OUT amount bigint, OUT margin_bp integer)
LANGUAGE sql STABLE AS $$
    SELECT t.total - t.h, CASE WHEN t.m > t.h THEN ((t.total - t.h) * 10000 / (t.m - t.h))::integer ELSE 0 END
    FROM requirement_totals(c) t
$$;

-- allowed / confirm / blocked; never shows the dealer price.
CREATE OR REPLACE FUNCTION check_price(c uuid, v bigint, price bigint) RETURNS text LANGUAGE sql STABLE AS $$
    SELECT CASE WHEN l.dealer IS NULL OR $3 < l.dealer OR $3 > l.mrp THEN 'blocked'
                WHEN $3 < l.soft THEN 'confirm'
                ELSE 'allowed' END
    FROM requirement_lines($1) l WHERE l.variant_id = $2
$$;

-- Cash under Rs 2 lakh per customer per India day; the same mobile counts as one person.
CREATE OR REPLACE FUNCTION cash_limit(cust uuid, amount bigint) RETURNS void LANGUAGE plpgsql AS $$
DECLARE mob text; used bigint;
BEGIN
    SELECT mobile INTO mob FROM customers WHERE id = cust;
    PERFORM pg_advisory_xact_lock(hashtext('cash:' || coalesce(mob, cust::text)));
    SELECT coalesce(sum(p.amount_paise), 0) INTO used
    FROM payments p
    LEFT JOIN proformas pf ON pf.id = p.proforma_id
    LEFT JOIN direct_docs d ON d.id = p.direct_id
    JOIN customers cu ON cu.id = coalesce(pf.customer_id, d.customer_id)
    WHERE p.method = 'cash' AND p.status <> 'closed'
      AND (cu.id = cust OR cu.mobile = mob)
      AND (p.marked_at AT TIME ZONE 'Asia/Kolkata')::date = (app_now() AT TIME ZONE 'Asia/Kolkata')::date;
    IF used + amount >= 20000000 THEN
        PERFORM fail('cash_limit', 'Cash of Rs 2 lakh or more from one customer in a day is not allowed');
    END IF;
END $$;

-- Earnings minus the margin share of refunded money.
CREATE OR REPLACE FUNCTION order_earnings(o uuid) RETURNS bigint LANGUAGE sql STABLE AS $$
    SELECT greatest(ord.earnings_paise - coalesce((
        SELECT sum(r.amount_paise * l.margin_paise / nullif(l.paid_paise, 0))
        FROM refunds r JOIN order_lines l ON l.id = r.order_line_id
        WHERE l.order_id = ord.id AND r.status = 'refunded'), 0), 0)::bigint
    FROM orders ord WHERE ord.id = $1
$$;

-- INV-2627-000001. Owner rights (the app may only read number_counters); only inside document steps.
CREATE OR REPLACE FUNCTION next_number(k text) RETURNS text
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp AS $$
DECLARE
    pre text;
    d date := (app_now() AT TIME ZONE 'Asia/Kolkata')::date;
    fy text := to_char(d - interval '3 months', 'YY') || to_char(d + interval '9 months', 'YY');
    n integer;
BEGIN
    IF pg_trigger_depth() = 0 THEN PERFORM fail('inside_only', 'Numbers are given only inside document steps'); END IF;
    SELECT prefix INTO pre FROM number_formats WHERE kind = k;
    IF pre IS NULL THEN PERFORM fail('no_format', format('No number format for %s', k)); END IF;
    INSERT INTO number_counters (prefix, financial_year, last_no) VALUES (pre, fy, 1)
    ON CONFLICT (prefix, financial_year) DO UPDATE SET last_no = number_counters.last_no + 1
    RETURNING last_no INTO n;
    RETURN pre || '-' || fy || '-' || lpad(n::text, 6, '0');
END $$;

CREATE OR REPLACE FUNCTION make_invoice(o uuid) RETURNS void LANGUAGE plpgsql AS $$
DECLARE
    ord orders;
    seller company_profile;
    cust jsonb;
    pos text;
BEGIN
    SELECT * INTO ord FROM orders WHERE id = o;
    SELECT * INTO seller FROM company_profile WHERE id = 1;
    IF NOT FOUND THEN PERFORM fail('no_company_profile', 'Fill in the company profile before invoicing'); END IF;
    cust := coalesce((SELECT customer_copy FROM proformas WHERE id = ord.proforma_id),
                     (SELECT customer_copy FROM direct_docs WHERE id = ord.direct_id));
    pos := cust ->> 'state_code';
    IF pos IS NULL THEN PERFORM fail('no_place_of_supply', 'The customer needs a state for the invoice'); END IF;

    WITH l AS (
        SELECT ol.id, ol.line_no, ol.qty,
               coalesce(pl.variant_copy, dl.variant_copy) AS variant_copy,
               coalesce(pl.hsn, dl.hsn) AS hsn,
               coalesce(pl.gst_bp, dl.gst_bp) AS gst_bp,
               coalesce(pl.mrp_paise, dl.mrp_paise) AS mrp,
               coalesce(pl.price_paise, dl.price_paise) AS price,
               g.*
        FROM order_lines ol
        LEFT JOIN proforma_lines pl ON pl.proforma_id = ord.proforma_id AND pl.line_no = ol.line_no
        LEFT JOIN direct_lines dl ON dl.doc_id = ord.direct_id AND dl.line_no = ol.line_no
        CROSS JOIN LATERAL gst_parts(ol.qty * coalesce(pl.price_paise, dl.price_paise),
                                     coalesce(pl.gst_bp, dl.gst_bp), pos = seller.state_code) g
        WHERE ol.order_id = o
    ), inv AS (
        INSERT INTO invoices (number, order_id, payment_id, customer_copy, seller_copy, seller_state_code, place_of_supply,
                              issued_at, total_paise, taxable_paise, gst_paise, cgst_paise, sgst_paise, igst_paise)
        SELECT next_number('invoice'), o, ord.payment_id, cust, to_jsonb(seller) - ARRAY['created_at', 'updated_at'],
               seller.state_code, pos, app_now(),
               sum(l.taxable + l.gst), sum(l.taxable), sum(l.gst), sum(l.cgst), sum(l.sgst), sum(l.igst)
        FROM l
        RETURNING id
    )
    INSERT INTO invoice_lines (invoice_id, order_id, line_no, order_line_id, variant_copy, hsn, gst_bp, qty, mrp_paise,
                               price_paise, amount_paise, taxable_paise, gst_paise, cgst_paise, sgst_paise, igst_paise)
    SELECT inv.id, o, l.line_no, l.id, l.variant_copy, l.hsn, l.gst_bp, l.qty, l.mrp,
           l.price, l.taxable + l.gst, l.taxable, l.gst, l.cgst, l.sgst, l.igst
    FROM l, inv;
END $$;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION company_rules() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    PERFORM need_admin();
    IF NEW.id <> 1 THEN PERFORM fail('one_row', 'company_profile has one row, id 1'); END IF;
    RETURN NEW;
END $$;

CREATE OR REPLACE FUNCTION accounts_rules() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE ch text[];
BEGIN
    IF TG_OP = 'INSERT' THEN
        PERFORM need_admin();
        IF NEW.status <> 'invited' OR NEW.session_version <> 1 THEN
            PERFORM fail('invited_first', 'A new account starts as invited');
        END IF;
        RETURN NEW;
    END IF;

    IF NEW.id <> OLD.id OR NEW.role <> OLD.role THEN PERFORM fail('fixed', 'Account id and role cannot change'); END IF;
    -- A new email or mobile counts as verified only if this same change verified it.
    IF NEW.email <> OLD.email AND NEW.email_verified_at IS NOT DISTINCT FROM OLD.email_verified_at THEN
        NEW.email_verified_at := NULL;
    END IF;
    IF NEW.mobile <> OLD.mobile AND NEW.mobile_verified_at IS NOT DISTINCT FROM OLD.mobile_verified_at THEN
        NEW.mobile_verified_at := NULL;
    END IF;
    IF NEW.status IN ('invited', 'active') THEN NEW.deactivation_reason := NULL; END IF;

    ch := changed_cols(to_jsonb(OLD), to_jsonb(NEW));
    IF from_app() AND NOT is_admin() THEN
        IF actor() IS NULL THEN
            -- Flows with no session: accepting an invite, resets, login lockout.
            -- Setting the invite's password may turn the account on. accounts_check1 and partner_has_sheet still apply.
            IF NOT ch <@ ARRAY['password_hash', 'email_verified_at', 'mobile_verified_at', 'status', 'login_locked_until', 'session_version']
               OR (NEW.status <> OLD.status AND NOT (OLD.status = 'invited' AND NEW.status = 'active' AND 'password_hash' = ANY (ch))) THEN
                PERFORM fail('not_allowed', 'This account change needs a signed-in user');
            END IF;
        ELSIF actor() = NEW.id AND OLD.status = 'active' THEN
            IF NOT ch <@ ARRAY['first_name', 'last_name', 'gender', 'email', 'email_verified_at', 'mobile', 'mobile_verified_at',
                               'password_hash', 'session_version', 'login_locked_until'] THEN
                PERFORM fail('admin_only', 'Only an Admin can change this');
            END IF;
        ELSE
            PERFORM fail('not_allowed', 'You cannot change this account');
        END IF;
    END IF;

    IF from_app() AND why() IS NULL AND (
           (OLD.status IN ('restricted', 'deactivated') AND NEW.status IN ('invited', 'active'))
        OR (OLD.login_locked_until > app_now() AND (NEW.login_locked_until IS NULL OR NEW.login_locked_until < OLD.login_locked_until))) THEN
        PERFORM fail('reason_needed', 'Give a reason to end a lockdown or turn an account back on');
    END IF;

    -- The last active Admin stays active.
    IF OLD.role = 'admin' AND OLD.status = 'active' AND NEW.status <> 'active' THEN
        PERFORM 1 FROM accounts WHERE role = 'admin' AND status = 'active' FOR UPDATE;
        IF NOT EXISTS (SELECT 1 FROM accounts WHERE role = 'admin' AND status = 'active' AND id <> NEW.id) THEN
            PERFORM fail('last_admin', 'The last active Admin cannot be restricted or deactivated');
        END IF;
    END IF;

    IF NEW.session_version < OLD.session_version THEN
        PERFORM fail('session_version', 'session_version only goes up');
    END IF;
    IF (ch && ARRAY['password_hash', 'status', 'email', 'mobile']
        OR ('login_locked_until' = ANY (ch) AND NEW.login_locked_until > app_now())) AND NEW.session_version = OLD.session_version THEN
        NEW.session_version := OLD.session_version + 1;
    END IF;
    RETURN NEW;
END $$;

CREATE OR REPLACE FUNCTION role_rows_rules() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN PERFORM need_admin(); RETURN NEW; END IF;
    IF NEW.id <> OLD.id OR NEW.role <> OLD.role THEN PERFORM fail('fixed', 'Id and role cannot change'); END IF;
    IF TG_TABLE_NAME = 'admins' THEN PERFORM need_admin(); RETURN NEW; END IF;

    -- partners: the Partner themself (a PIN-locked Partner too, to set a new PIN) or an Admin with a reason
    IF from_app() AND NOT (is_admin() AND why() IS NOT NULL)
       AND NOT (actor() = NEW.id AND EXISTS (SELECT 1 FROM accounts WHERE id = NEW.id AND status = 'active')) THEN
        PERFORM fail('owner_only', 'Only the Partner, or an Admin with a reason, can change this');
    END IF;
    IF OLD.pin_locked_at IS NOT NULL AND NEW.pin_locked_at IS NULL AND NEW.pin_hash IS NOT DISTINCT FROM OLD.pin_hash THEN
        PERFORM fail('pin_locked', 'Only a new PIN unlocks the PIN');
    END IF;
    IF OLD.pin_locked_at IS NOT NULL AND actor() = NEW.id
       AND NOT changed_cols(to_jsonb(OLD), to_jsonb(NEW)) <@ ARRAY['pin_hash', 'pin_locked_at'] THEN
        PERFORM fail('pin_locked', 'Set a new PIN first');
    END IF;
    RETURN NEW;
END $$;

CREATE OR REPLACE FUNCTION bank_rules() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        PERFORM need_owner(NEW.partner_id);
        IF NEW.status <> 'pending' OR NEW.decided_by IS NOT NULL THEN
            PERFORM fail('pending_first', 'A new bank account starts as pending');
        END IF;
        RETURN NEW;
    END IF;
    IF NOT changed_cols(to_jsonb(OLD), to_jsonb(NEW)) <@ ARRAY['status', 'decided_by'] THEN
        PERFORM fail('no_edits', 'Bank details cannot be edited; add a new bank account');
    END IF;
    IF OLD.status = 'approved' AND NEW.status = 'replaced' AND inside() THEN RETURN NEW; END IF;
    PERFORM need_admin();
    IF OLD.status <> 'pending' OR NEW.status NOT IN ('approved', 'rejected') THEN
        PERFORM fail('decided', 'Only a pending bank account can be approved or rejected');
    END IF;
    NEW.decided_by := coalesce(actor(), NEW.decided_by);
    IF NEW.status = 'approved' THEN
        UPDATE partner_bank_accounts SET status = 'replaced' WHERE partner_id = NEW.partner_id AND status = 'approved';
    END IF;
    RETURN NEW;
END $$;

-- End of transaction: an active Partner has a current, unarchived price sheet.
CREATE OR REPLACE FUNCTION partner_has_sheet() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE p uuid;
BEGIN
    IF TG_TABLE_NAME = 'accounts' THEN p := NEW.id; ELSE p := NEW.partner_id; END IF;
    IF EXISTS (SELECT 1 FROM accounts WHERE id = p AND role = 'partner' AND status = 'active')
       AND NOT EXISTS (SELECT 1 FROM price_sheet_assignments a JOIN price_sheets s ON s.id = a.sheet_id
                       WHERE a.partner_id = p AND a.ended_at IS NULL AND s.archived_at IS NULL) THEN
        PERFORM fail('no_sheet', 'An active Partner needs a price sheet');
    END IF;
    RETURN NULL;
END $$;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION products_rules() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    IF NEW.brand_id <> OLD.brand_id THEN PERFORM fail('fixed', 'A product cannot move to another brand'); END IF;
    RETURN NEW;
END $$;

CREATE OR REPLACE FUNCTION variants_row_rules() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    IF NEW.product_id <> OLD.product_id THEN PERFORM fail('fixed', 'A variant cannot move to another product'); END IF;
    IF OLD.status = 'archived' AND NEW.status <> 'archived' THEN PERFORM fail('archived', 'An archived variant stays archived'); END IF;
    IF OLD.status <> 'draft' AND NEW.status = 'draft' THEN PERFORM fail('no_draft', 'A variant cannot go back to draft'); END IF;
    IF NEW.mrp_paise IS DISTINCT FROM OLD.mrp_paise AND EXISTS (
        SELECT 1 FROM price_sheet_items i JOIN price_sheet_versions v ON v.id = i.version_id
        WHERE i.variant_id = NEW.id AND v.status = 'published' AND NOT i.excluded
          AND (NEW.mrp_paise IS NULL OR i.dlp_paise + i.markup_paise > NEW.mrp_paise)
    ) THEN
        PERFORM fail('mrp_below_dealer', 'MRP cannot go below a published dealer price');
    END IF;
    RETURN NEW;
END $$;

-- End of transaction: active variant has complete attributes; a product with an active variant has an
-- active main variant; all variants of a product share one type.
CREATE OR REPLACE FUNCTION variant_finish() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE v bigint; p bigint; tbl text; ok boolean; types integer;
BEGIN
    IF TG_TABLE_NAME = 'product_variants' THEN v := NEW.id; ELSE v := NEW.variant_id; END IF;
    SELECT pv.product_id, k.attribute_table INTO p, tbl
    FROM product_variants pv JOIN products pr ON pr.id = pv.product_id JOIN product_kinds k ON k.id = pr.kind_id
    WHERE pv.id = v;

    IF EXISTS (SELECT 1 FROM product_variants WHERE id = v AND status = 'active') THEN
        EXECUTE format('SELECT complete FROM %I WHERE variant_id = $1', tbl) INTO ok USING v;
        IF ok IS NOT TRUE THEN
            PERFORM fail('attributes_missing', format('Variant %s needs every required attribute to be active', v));
        END IF;
    END IF;
    IF EXISTS (SELECT 1 FROM product_variants WHERE product_id = p AND status = 'active')
       AND NOT EXISTS (SELECT 1 FROM product_variants WHERE product_id = p AND is_main AND status = 'active') THEN
        PERFORM fail('main_variant', format('Product %s needs an active main variant', p));
    END IF;
    IF tbl IN ('laminate_attributes', 'louver_attributes', 'panel_attributes', 'ply_attributes') THEN
        EXECUTE format('SELECT count(DISTINCT type) FROM %I WHERE product_id = $1', tbl) INTO types USING p;
        IF types > 1 THEN PERFORM fail('mixed_types', format('All variants of product %s must have the same type', p)); END IF;
    END IF;
    RETURN NULL;
END $$;

-- A rule names a real attribute column, or products.brand_id / products.kind_id.
CREATE OR REPLACE FUNCTION price_rule_column() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    IF NEW.attribute_table = 'products' AND NEW.attribute_column IN ('brand_id', 'kind_id') THEN RETURN NEW; END IF;
    IF NEW.attribute_column IN ('variant_id', 'product_id', 'kind_id', 'complete', 'created_at', 'updated_at')
       OR NOT EXISTS (
           SELECT 1 FROM product_kinds k
           JOIN pg_attribute a ON a.attrelid = to_regclass(quote_ident(k.attribute_table))
           WHERE k.attribute_table = NEW.attribute_table AND a.attname = NEW.attribute_column
             AND a.attnum > 0 AND NOT a.attisdropped) THEN
        PERFORM fail('bad_rule_column', format('%s.%s is not an attribute', NEW.attribute_table, NEW.attribute_column));
    END IF;
    RETURN NEW;
END $$;

CREATE OR REPLACE FUNCTION versions_rules() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE bad bigint;
BEGIN
    IF TG_OP = 'INSERT' THEN
        PERFORM need_admin();
        IF NEW.status <> 'draft' OR NEW.published_at IS NOT NULL OR NEW.published_by IS NOT NULL THEN
            PERFORM fail('draft_first', 'A new version starts as a draft');
        END IF;
        PERFORM 1 FROM price_sheets WHERE id = NEW.sheet_id FOR UPDATE;
        NEW.version := coalesce((SELECT max(version) FROM price_sheet_versions WHERE sheet_id = NEW.sheet_id), 0) + 1;
        RETURN NEW;
    END IF;
    IF NEW.sheet_id <> OLD.sheet_id OR NEW.version <> OLD.version THEN PERFORM fail('fixed', 'Sheet and version number cannot change'); END IF;
    IF OLD.status = 'published' AND NEW.status = 'superseded' AND inside() THEN RETURN NEW; END IF;
    PERFORM need_admin();
    IF OLD.status <> 'draft' THEN PERFORM fail('frozen', 'Only a draft version can change'); END IF;

    IF NEW.status = 'published' THEN
        SELECT i.variant_id INTO bad
        FROM price_sheet_items i
        JOIN product_variants pv ON pv.id = i.variant_id
        LEFT JOIN distributor_rates_dlp r ON r.variant_id = i.variant_id AND r.distributor_id = i.distributor_id
        WHERE i.version_id = NEW.id AND NOT i.excluded
          AND (i.markup_paise IS NULL OR r.dlp_paise IS NULL OR r.archived_at IS NOT NULL
               OR i.dlp_paise IS DISTINCT FROM r.dlp_paise OR pv.mrp_paise IS NULL
               OR i.dlp_paise + i.markup_paise > pv.mrp_paise)
        LIMIT 1;
        IF FOUND THEN
            PERFORM fail('not_ready', format('Variant %s: distributor, DLP or markup missing, DLP changed, or dealer price above MRP', bad));
        END IF;
        NEW.published_at := app_now();
        NEW.published_by := coalesce(actor(), NEW.published_by);
        UPDATE price_sheet_versions SET status = 'superseded' WHERE sheet_id = NEW.sheet_id AND status = 'published';
    ELSIF NEW.status NOT IN ('draft', 'discarded') THEN
        PERFORM fail('bad_status', 'A draft can only be published or discarded');
    END IF;
    RETURN NEW;
END $$;

-- price_sheet_brand_distributors, price_rules, price_sheet_items: change only while the version is a draft.
CREATE OR REPLACE FUNCTION draft_only() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE vs bigint[];
BEGIN
    PERFORM need_admin();
    IF TG_OP <> 'INSERT' THEN vs := vs || OLD.version_id; END IF;
    IF TG_OP <> 'DELETE' THEN vs := vs || NEW.version_id; END IF;
    IF EXISTS (SELECT 1 FROM price_sheet_versions WHERE id = ANY (vs) AND status <> 'draft') THEN
        PERFORM fail('not_draft', 'Only a draft price sheet version can change');
    END IF;
    IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
    IF TG_TABLE_NAME = 'price_sheet_items' THEN
        -- Distributor starts as the brand default; DLP is copied from that distributor.
        NEW.distributor_id := coalesce(NEW.distributor_id, (
            SELECT bd.distributor_id FROM price_sheet_brand_distributors bd
            JOIN product_variants pv ON pv.id = NEW.variant_id
            JOIN products p ON p.id = pv.product_id
            WHERE bd.version_id = NEW.version_id AND bd.brand_id = p.brand_id));
        NEW.dlp_paise := (SELECT dlp_paise FROM distributor_rates_dlp
                          WHERE variant_id = NEW.variant_id AND distributor_id = NEW.distributor_id);
    END IF;
    RETURN NEW;
END $$;

CREATE OR REPLACE FUNCTION assignment_rules() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    PERFORM need_admin();
    IF TG_OP = 'INSERT' THEN
        IF NOT EXISTS (SELECT 1 FROM price_sheets s JOIN price_sheet_versions v ON v.sheet_id = s.id AND v.status = 'published'
                       WHERE s.id = NEW.sheet_id AND s.archived_at IS NULL) THEN
            PERFORM fail('sheet_not_live', 'Assign a sheet that is published and not archived');
        END IF;
        NEW.started_at := app_now();
        NEW.ended_at := NULL;
        -- The new sheet replaces the current one.
        UPDATE price_sheet_assignments SET ended_at = NEW.started_at WHERE partner_id = NEW.partner_id AND ended_at IS NULL;
        RETURN NEW;
    END IF;
    IF OLD.ended_at IS NOT NULL OR NEW.ended_at IS NULL
       OR NOT changed_cols(to_jsonb(OLD), to_jsonb(NEW)) <@ ARRAY['ended_at'] THEN
        PERFORM fail('frozen', 'An assignment can only be ended, once');
    END IF;
    NEW.ended_at := greatest(app_now(), OLD.started_at);
    RETURN NEW;
END $$;

CREATE OR REPLACE FUNCTION sheet_rules() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    PERFORM need_admin();
    IF OLD.archived_at IS NOT NULL AND NEW.archived_at IS DISTINCT FROM OLD.archived_at THEN
        PERFORM fail('archived', 'An archived sheet stays archived');
    END IF;
    IF OLD.archived_at IS NULL AND NEW.archived_at IS NOT NULL
       AND EXISTS (SELECT 1 FROM price_sheet_assignments WHERE sheet_id = NEW.id AND ended_at IS NULL) THEN
        PERFORM fail('sheet_in_use', 'A sheet a Partner uses cannot be archived');
    END IF;
    RETURN NEW;
END $$;
--> statement-breakpoint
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
--> statement-breakpoint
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
--> statement-breakpoint
CREATE OR REPLACE FUNCTION orders_rules() RETURNS trigger LANGUAGE plpgsql AS $$
-- earnings_paise is generated, so it reads as NULL in NEW here.
DECLARE ch text[] := array_remove(changed_cols(to_jsonb(OLD), to_jsonb(NEW)), 'earnings_paise');
BEGIN
    IF inside() AND ch <@ ARRAY['status', 'earnings_status'] THEN RETURN NEW; END IF;
    IF NOT (ch = ARRAY['earnings_status'] AND OLD.earnings_status = 'provisional' AND NEW.earnings_status = 'locked') THEN
        PERFORM fail('no_edits', 'Orders cannot be edited');
    END IF;
    PERFORM need_admin();
    IF OLD.direct_id IS NOT NULL THEN PERFORM fail('no_earnings', 'Direct sales have no earnings'); END IF;
    IF EXISTS (SELECT 1 FROM order_lines WHERE order_id = OLD.id
               AND (delivered_qty < qty OR replacing_qty > 0 OR app_now() < last_delivered_at + return_days * interval '1 day'))
       OR EXISTS (SELECT 1 FROM refunds r JOIN order_lines l ON l.id = r.order_line_id
                  WHERE l.order_id = OLD.id AND r.status = 'scheduled')
       OR EXISTS (SELECT 1 FROM order_change_requests WHERE order_id = OLD.id AND status = 'open') THEN
        PERFORM fail('not_lockable', 'Earnings lock after full delivery and the return window, with nothing open');
    END IF;
    RETURN NEW;
END $$;

CREATE OR REPLACE FUNCTION change_request_rules() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE ord orders;
BEGIN
    IF TG_OP = 'INSERT' THEN
        SELECT * INTO ord FROM orders WHERE id = NEW.order_id;
        IF ord.partner_id IS NULL THEN PERFORM need_admin(); ELSE PERFORM need_owner(ord.partner_id); END IF;
        IF NEW.status <> 'open' THEN PERFORM fail('open_first', 'A request starts open'); END IF;
        IF ord.status <> 'confirmed' THEN PERFORM fail('dispatched', 'Changes can be asked only before dispatch'); END IF;
        NEW.requested_by := coalesce(actor(), NEW.requested_by);
        RETURN NEW;
    END IF;
    PERFORM need_admin();
    IF OLD.status <> 'open' OR NEW.status NOT IN ('approved', 'rejected')
       OR NOT changed_cols(to_jsonb(OLD), to_jsonb(NEW)) <@ ARRAY['status'] THEN
        PERFORM fail('decided', 'An Admin approves or rejects an open request, once');
    END IF;
    RETURN NEW;
END $$;

CREATE OR REPLACE FUNCTION dispatch_rules() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    PERFORM need_admin();
    IF TG_OP = 'INSERT' THEN
        IF NEW.delivered_at IS NOT NULL OR NEW.confirmed_by IS NOT NULL THEN
            PERFORM fail('deliver_later', 'Add the lines first, then confirm delivery');
        END IF;
        RETURN NEW;
    END IF;
    IF NOT changed_cols(to_jsonb(OLD), to_jsonb(NEW)) <@ ARRAY['transporter', 'delivered_at', 'confirmed_by'] THEN
        PERFORM fail('fixed', 'Only transporter and delivery can change');
    END IF;
    IF OLD.delivered_at IS NOT NULL THEN PERFORM fail('confirmed', 'A delivery is confirmed once'); END IF;
    IF NEW.delivered_at IS NOT NULL THEN
        IF NEW.delivered_at > app_now() THEN PERFORM fail('future_delivery', 'Delivery time cannot be in the future'); END IF;
        IF NOT EXISTS (SELECT 1 FROM dispatch_lines WHERE dispatch_id = NEW.id) THEN
            PERFORM fail('no_lines', 'This dispatch has no items');
        END IF;
        NEW.confirmed_by := coalesce(actor(), NEW.confirmed_by);
        UPDATE order_lines ol
           SET delivered_qty = ol.delivered_qty + dl.qty,
               last_delivered_at = greatest(ol.last_delivered_at, NEW.delivered_at)
          FROM dispatch_lines dl
         WHERE dl.dispatch_id = NEW.id AND ol.id = dl.order_line_id;
        UPDATE orders SET status = 'delivered'
         WHERE id = NEW.order_id
           AND NOT EXISTS (SELECT 1 FROM order_lines WHERE order_id = NEW.order_id AND delivered_qty < qty);
    END IF;
    RETURN NEW;
END $$;

CREATE OR REPLACE FUNCTION dispatch_line_add() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    PERFORM need_admin();
    IF EXISTS (SELECT 1 FROM dispatches WHERE id = NEW.dispatch_id AND delivered_at IS NOT NULL) THEN
        PERFORM fail('confirmed', 'This dispatch is already delivered');
    END IF;
    UPDATE order_lines SET dispatched_qty = dispatched_qty + NEW.qty WHERE id = NEW.order_line_id;
    UPDATE orders o
       SET status = CASE WHEN EXISTS (SELECT 1 FROM order_lines WHERE order_id = o.id AND dispatched_qty < qty)
                         THEN 'part_dispatched' ELSE 'dispatched' END
     WHERE id = NEW.order_id;
    RETURN NEW;
END $$;

CREATE OR REPLACE FUNCTION return_add() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE l order_lines;
BEGIN
    PERFORM need_admin();
    SELECT * INTO l FROM order_lines WHERE id = NEW.order_line_id FOR UPDATE;
    IF EXISTS (SELECT 1 FROM orders WHERE id = l.order_id AND earnings_status <> 'provisional') THEN
        PERFORM fail('earnings_locked', 'Returns are taken only before earnings lock');
    END IF;
    IF l.return_days = 0 OR l.last_delivered_at IS NULL
       OR app_now() > l.last_delivered_at + l.return_days * interval '1 day' THEN
        PERFORM fail('return_window', 'Outside the return window');
    END IF;
    NEW.returned_by := coalesce(actor(), NEW.returned_by);
    NEW.returned_at := app_now();
    UPDATE order_lines SET returned_qty = returned_qty + NEW.qty WHERE id = l.id;
    RETURN NEW;
END $$;

CREATE OR REPLACE FUNCTION replacement_rules() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE l order_lines;
BEGIN
    PERFORM need_admin();
    IF TG_OP = 'INSERT' THEN
        SELECT * INTO l FROM order_lines WHERE id = NEW.order_line_id FOR UPDATE;
        IF l.return_days = 0 OR l.last_delivered_at IS NULL
           OR app_now() > l.last_delivered_at + l.return_days * interval '1 day' THEN
            PERFORM fail('return_window', 'Outside the return window');
        END IF;
        IF NEW.status <> 'open' THEN PERFORM fail('open_first', 'A replacement starts open'); END IF;
        NEW.made_by := coalesce(actor(), NEW.made_by);
        NEW.done_by := NULL;
        NEW.done_at := NULL;
        NEW.cancel_reason := NULL;
        UPDATE order_lines SET replacing_qty = replacing_qty + NEW.qty WHERE id = l.id;
        RETURN NEW;
    END IF;
    IF OLD.status <> 'open' OR NEW.status NOT IN ('delivered', 'cancelled')
       OR NOT changed_cols(to_jsonb(OLD), to_jsonb(NEW)) <@ ARRAY['status', 'done_by', 'done_at', 'cancel_reason'] THEN
        PERFORM fail('finished', 'A replacement finishes once, as delivered or cancelled');
    END IF;
    IF NEW.status = 'cancelled' AND coalesce(btrim(NEW.cancel_reason), '') = '' THEN
        PERFORM fail('reason_needed', 'Give a reason to cancel');
    END IF;
    NEW.done_by := coalesce(actor(), NEW.done_by);
    NEW.done_at := app_now();
    UPDATE order_lines SET replacing_qty = replacing_qty - OLD.qty WHERE id = OLD.order_line_id;
    RETURN NEW;
END $$;

CREATE OR REPLACE FUNCTION refund_rules() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE l order_lines;
BEGIN
    PERFORM need_admin();
    IF TG_OP = 'UPDATE' THEN
        IF OLD.status = 'refunded' THEN PERFORM fail('final', 'A refunded refund is final'); END IF;
        IF NOT changed_cols(to_jsonb(OLD), to_jsonb(NEW)) <@ ARRAY['status', 'transaction_id', 'remark', 'refunded_at', 'refunded_by'] THEN
            PERFORM fail('fixed', 'Only the refund outcome can change');
        END IF;
        IF NEW.status = 'refunded' THEN
            NEW.refunded_by := coalesce(actor(), NEW.refunded_by);
            NEW.refunded_at := app_now();
        END IF;
        RETURN NEW;
    END IF;

    IF NEW.status <> 'scheduled' THEN PERFORM fail('scheduled_first', 'A refund starts as scheduled'); END IF;
    PERFORM 1 FROM payments WHERE id = NEW.payment_id FOR UPDATE;
    IF NEW.order_line_id IS NULL AND EXISTS (SELECT 1 FROM invoices WHERE payment_id = NEW.payment_id) THEN
        PERFORM fail('line_needed', 'This payment has an invoice: pick the item to refund');
    END IF;
    IF NEW.order_line_id IS NOT NULL THEN
        SELECT ol.* INTO l FROM order_lines ol JOIN orders o ON o.id = ol.order_id
        WHERE ol.id = NEW.order_line_id AND o.payment_id = NEW.payment_id;
        IF NOT FOUND THEN PERFORM fail('wrong_line', 'The item is not in the order of this payment'); END IF;
        IF NEW.amount_paise + coalesce((SELECT sum(amount_paise) FROM refunds WHERE order_line_id = l.id), 0) > l.paid_paise THEN
            PERFORM fail('too_much', 'Refunds cannot exceed what was paid for the item');
        END IF;
    END IF;
    IF NEW.amount_paise + coalesce((SELECT sum(amount_paise) FROM refunds WHERE payment_id = NEW.payment_id), 0)
       > (SELECT amount_paise FROM payments WHERE id = NEW.payment_id) THEN
        PERFORM fail('too_much', 'Refunds cannot exceed the payment');
    END IF;
    RETURN NEW;
END $$;

CREATE OR REPLACE FUNCTION make_credit_note() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE il invoice_lines; inv invoices;
BEGIN
    IF NEW.status <> 'refunded' OR OLD.status = 'refunded' OR NEW.order_line_id IS NULL THEN RETURN NULL; END IF;
    SELECT * INTO il FROM invoice_lines WHERE order_line_id = NEW.order_line_id;
    IF NOT FOUND THEN RETURN NULL; END IF;
    SELECT * INTO inv FROM invoices WHERE id = il.invoice_id;
    INSERT INTO credit_notes (number, refund_id, invoice_id, line_no, issued_at, gst_bp, place_of_supply,
                              total_paise, taxable_paise, gst_paise, cgst_paise, sgst_paise, igst_paise)
    SELECT next_number('credit_note'), NEW.id, il.invoice_id, il.line_no, app_now(), il.gst_bp, inv.place_of_supply,
           g.taxable + g.gst, g.taxable, g.gst, g.cgst, g.sgst, g.igst
    FROM gst_parts(NEW.amount_paise, il.gst_bp, inv.seller_state_code = inv.place_of_supply) g;
    RETURN NULL;
END $$;

CREATE OR REPLACE FUNCTION remittance_rules() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    PERFORM need_admin();
    IF TG_OP = 'UPDATE' AND (NEW.order_id <> OLD.order_id OR NEW.distributor_id <> OLD.distributor_id) THEN
        PERFORM fail('fixed', 'Order and distributor cannot change');
    END IF;
    IF NOT EXISTS (SELECT 1 FROM orders o JOIN payments p ON p.id = o.payment_id
                   WHERE o.id = NEW.order_id AND p.collected_by = 'distributor'
                     AND EXISTS (SELECT 1 FROM order_lines WHERE order_id = o.id AND distributor_id = NEW.distributor_id)) THEN
        PERFORM fail('not_distributor_paid', 'Only for orders whose payment a distributor of the order took');
    END IF;
    IF EXISTS (SELECT 1 FROM orders WHERE id = NEW.order_id AND earnings_status = 'settled') THEN
        PERFORM fail('settled', 'Fixed after settlement');
    END IF;
    RETURN NEW;
END $$;

CREATE OR REPLACE FUNCTION settlement_rules() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    IF TG_OP = 'UPDATE' THEN PERFORM fail('no_edits', 'Settlements cannot be edited'); END IF;
    PERFORM need_admin();
    RETURN NEW;
END $$;

CREATE OR REPLACE FUNCTION settlement_order_rules() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE s settlements; ord orders; so_far bigint;
BEGIN
    IF TG_OP = 'UPDATE' THEN PERFORM fail('no_edits', 'Settlements cannot be edited'); END IF;
    PERFORM need_admin();
    SELECT * INTO s FROM settlements WHERE id = NEW.settlement_id FOR UPDATE;
    SELECT * INTO ord FROM orders WHERE id = NEW.order_id;
    IF ord.earnings_status <> 'locked' OR ord.partner_id IS DISTINCT FROM s.partner_id THEN
        PERFORM fail('not_settleable', 'Only locked earnings of the same Partner');
    END IF;
    IF (SELECT collected_by FROM payments WHERE id = ord.payment_id) = 'distributor'
       AND (NOT EXISTS (SELECT 1 FROM distributor_remittances WHERE order_id = ord.id)
            OR EXISTS (SELECT 1 FROM distributor_remittances WHERE order_id = ord.id AND status <> 'reconciled')) THEN
        PERFORM fail('not_reconciled', 'The distributor money for this order is not reconciled');
    END IF;
    IF s.method = 'cash' THEN
        IF (SELECT method FROM payments WHERE id = ord.payment_id) <> 'cash' THEN
            PERFORM fail('not_cash', 'Settle in cash only when the customer paid cash');
        END IF;
        SELECT coalesce(sum(order_earnings(order_id)), 0) INTO so_far FROM settlement_orders WHERE settlement_id = s.id;
        IF so_far + order_earnings(ord.id) >= 20000000 THEN
            PERFORM fail('cash_limit', 'A cash settlement must stay under Rs 2 lakh');
        END IF;
    END IF;
    UPDATE orders SET earnings_status = 'settled' WHERE id = ord.id;
    RETURN NEW;
END $$;
--> statement-breakpoint
CREATE OR REPLACE TRIGGER partner_bank_accounts_limit
        BEFORE INSERT OR UPDATE OF partner_id ON partner_bank_accounts
        FOR EACH ROW EXECUTE FUNCTION limit_partner_bank_accounts();
--> statement-breakpoint
CREATE OR REPLACE TRIGGER z_no_change BEFORE UPDATE OR DELETE ON history FOR EACH ROW EXECUTE FUNCTION history_guard();
CREATE OR REPLACE TRIGGER z_no_truncate BEFORE TRUNCATE ON history FOR EACH STATEMENT EXECUTE FUNCTION no_change();
--> statement-breakpoint
CREATE OR REPLACE TRIGGER zz_touch BEFORE INSERT OR UPDATE ON states FOR EACH ROW EXECUTE FUNCTION touch();
CREATE OR REPLACE TRIGGER y_history AFTER INSERT OR UPDATE OR DELETE ON states FOR EACH ROW EXECUTE FUNCTION write_history();
CREATE OR REPLACE TRIGGER z_no_delete BEFORE DELETE ON states FOR EACH ROW EXECUTE FUNCTION no_change();
CREATE OR REPLACE TRIGGER z_no_truncate BEFORE TRUNCATE ON states FOR EACH STATEMENT EXECUTE FUNCTION no_change();

CREATE OR REPLACE TRIGGER zz_touch BEFORE INSERT OR UPDATE ON company_profile FOR EACH ROW EXECUTE FUNCTION touch();
CREATE OR REPLACE TRIGGER y_history AFTER INSERT OR UPDATE OR DELETE ON company_profile FOR EACH ROW EXECUTE FUNCTION write_history();
CREATE OR REPLACE TRIGGER z_no_delete BEFORE DELETE ON company_profile FOR EACH ROW EXECUTE FUNCTION no_change();
CREATE OR REPLACE TRIGGER z_no_truncate BEFORE TRUNCATE ON company_profile FOR EACH STATEMENT EXECUTE FUNCTION no_change();

CREATE OR REPLACE TRIGGER zz_touch BEFORE INSERT OR UPDATE ON finish_options FOR EACH ROW EXECUTE FUNCTION touch();
CREATE OR REPLACE TRIGGER y_history AFTER INSERT OR UPDATE OR DELETE ON finish_options FOR EACH ROW EXECUTE FUNCTION write_history();
CREATE OR REPLACE TRIGGER z_no_delete BEFORE DELETE ON finish_options FOR EACH ROW EXECUTE FUNCTION no_change();
CREATE OR REPLACE TRIGGER z_no_truncate BEFORE TRUNCATE ON finish_options FOR EACH STATEMENT EXECUTE FUNCTION no_change();

CREATE OR REPLACE TRIGGER zz_touch BEFORE INSERT OR UPDATE ON dimensions_options FOR EACH ROW EXECUTE FUNCTION touch();
CREATE OR REPLACE TRIGGER y_history AFTER INSERT OR UPDATE OR DELETE ON dimensions_options FOR EACH ROW EXECUTE FUNCTION write_history();
CREATE OR REPLACE TRIGGER z_no_delete BEFORE DELETE ON dimensions_options FOR EACH ROW EXECUTE FUNCTION no_change();
CREATE OR REPLACE TRIGGER z_no_truncate BEFORE TRUNCATE ON dimensions_options FOR EACH STATEMENT EXECUTE FUNCTION no_change();

CREATE OR REPLACE TRIGGER zz_touch BEFORE INSERT OR UPDATE ON accounts FOR EACH ROW EXECUTE FUNCTION touch();
CREATE OR REPLACE TRIGGER y_history AFTER INSERT OR UPDATE OR DELETE ON accounts FOR EACH ROW EXECUTE FUNCTION write_history();
CREATE OR REPLACE TRIGGER z_no_delete BEFORE DELETE ON accounts FOR EACH ROW EXECUTE FUNCTION no_change();
CREATE OR REPLACE TRIGGER z_no_truncate BEFORE TRUNCATE ON accounts FOR EACH STATEMENT EXECUTE FUNCTION no_change();

CREATE OR REPLACE TRIGGER zz_touch BEFORE INSERT OR UPDATE ON admins FOR EACH ROW EXECUTE FUNCTION touch();
CREATE OR REPLACE TRIGGER y_history AFTER INSERT OR UPDATE OR DELETE ON admins FOR EACH ROW EXECUTE FUNCTION write_history();
CREATE OR REPLACE TRIGGER z_no_delete BEFORE DELETE ON admins FOR EACH ROW EXECUTE FUNCTION no_change();
CREATE OR REPLACE TRIGGER z_no_truncate BEFORE TRUNCATE ON admins FOR EACH STATEMENT EXECUTE FUNCTION no_change();

CREATE OR REPLACE TRIGGER zz_touch BEFORE INSERT OR UPDATE ON partners FOR EACH ROW EXECUTE FUNCTION touch();
CREATE OR REPLACE TRIGGER y_history AFTER INSERT OR UPDATE OR DELETE ON partners FOR EACH ROW EXECUTE FUNCTION write_history();
CREATE OR REPLACE TRIGGER z_no_delete BEFORE DELETE ON partners FOR EACH ROW EXECUTE FUNCTION no_change();
CREATE OR REPLACE TRIGGER z_no_truncate BEFORE TRUNCATE ON partners FOR EACH STATEMENT EXECUTE FUNCTION no_change();

CREATE OR REPLACE TRIGGER zz_touch BEFORE INSERT OR UPDATE ON partner_bank_accounts FOR EACH ROW EXECUTE FUNCTION touch();
CREATE OR REPLACE TRIGGER y_history AFTER INSERT OR UPDATE OR DELETE ON partner_bank_accounts FOR EACH ROW EXECUTE FUNCTION write_history();
CREATE OR REPLACE TRIGGER z_no_delete BEFORE DELETE ON partner_bank_accounts FOR EACH ROW EXECUTE FUNCTION no_change();
CREATE OR REPLACE TRIGGER z_no_truncate BEFORE TRUNCATE ON partner_bank_accounts FOR EACH STATEMENT EXECUTE FUNCTION no_change();

CREATE OR REPLACE TRIGGER zz_touch BEFORE INSERT OR UPDATE ON categories FOR EACH ROW EXECUTE FUNCTION touch();
CREATE OR REPLACE TRIGGER y_history AFTER INSERT OR UPDATE OR DELETE ON categories FOR EACH ROW EXECUTE FUNCTION write_history();
CREATE OR REPLACE TRIGGER z_no_delete BEFORE DELETE ON categories FOR EACH ROW EXECUTE FUNCTION no_change();
CREATE OR REPLACE TRIGGER z_no_truncate BEFORE TRUNCATE ON categories FOR EACH STATEMENT EXECUTE FUNCTION no_change();

CREATE OR REPLACE TRIGGER zz_touch BEFORE INSERT OR UPDATE ON product_kinds FOR EACH ROW EXECUTE FUNCTION touch();
CREATE OR REPLACE TRIGGER y_history AFTER INSERT OR UPDATE OR DELETE ON product_kinds FOR EACH ROW EXECUTE FUNCTION write_history();
CREATE OR REPLACE TRIGGER z_no_delete BEFORE DELETE ON product_kinds FOR EACH ROW EXECUTE FUNCTION no_change();
CREATE OR REPLACE TRIGGER z_no_truncate BEFORE TRUNCATE ON product_kinds FOR EACH STATEMENT EXECUTE FUNCTION no_change();

CREATE OR REPLACE TRIGGER zz_touch BEFORE INSERT OR UPDATE ON brands FOR EACH ROW EXECUTE FUNCTION touch();
CREATE OR REPLACE TRIGGER y_history AFTER INSERT OR UPDATE OR DELETE ON brands FOR EACH ROW EXECUTE FUNCTION write_history();
CREATE OR REPLACE TRIGGER z_no_delete BEFORE DELETE ON brands FOR EACH ROW EXECUTE FUNCTION no_change();
CREATE OR REPLACE TRIGGER z_no_truncate BEFORE TRUNCATE ON brands FOR EACH STATEMENT EXECUTE FUNCTION no_change();

CREATE OR REPLACE TRIGGER zz_touch BEFORE INSERT OR UPDATE ON collections FOR EACH ROW EXECUTE FUNCTION touch();
CREATE OR REPLACE TRIGGER y_history AFTER INSERT OR UPDATE OR DELETE ON collections FOR EACH ROW EXECUTE FUNCTION write_history();
CREATE OR REPLACE TRIGGER z_no_delete BEFORE DELETE ON collections FOR EACH ROW EXECUTE FUNCTION no_change();
CREATE OR REPLACE TRIGGER z_no_truncate BEFORE TRUNCATE ON collections FOR EACH STATEMENT EXECUTE FUNCTION no_change();

CREATE OR REPLACE TRIGGER zz_touch BEFORE INSERT OR UPDATE ON products FOR EACH ROW EXECUTE FUNCTION touch();
CREATE OR REPLACE TRIGGER y_history AFTER INSERT OR UPDATE OR DELETE ON products FOR EACH ROW EXECUTE FUNCTION write_history();
CREATE OR REPLACE TRIGGER z_no_delete BEFORE DELETE ON products FOR EACH ROW EXECUTE FUNCTION no_change();
CREATE OR REPLACE TRIGGER z_no_truncate BEFORE TRUNCATE ON products FOR EACH STATEMENT EXECUTE FUNCTION no_change();

CREATE OR REPLACE TRIGGER zz_touch BEFORE INSERT OR UPDATE ON product_variants FOR EACH ROW EXECUTE FUNCTION touch();
CREATE OR REPLACE TRIGGER y_history AFTER INSERT OR UPDATE OR DELETE ON product_variants FOR EACH ROW EXECUTE FUNCTION write_history();
CREATE OR REPLACE TRIGGER z_no_delete BEFORE DELETE ON product_variants FOR EACH ROW EXECUTE FUNCTION no_change();
CREATE OR REPLACE TRIGGER z_no_truncate BEFORE TRUNCATE ON product_variants FOR EACH STATEMENT EXECUTE FUNCTION no_change();

CREATE OR REPLACE TRIGGER zz_touch BEFORE INSERT OR UPDATE ON laminate_attributes FOR EACH ROW EXECUTE FUNCTION touch();
CREATE OR REPLACE TRIGGER y_history AFTER INSERT OR UPDATE OR DELETE ON laminate_attributes FOR EACH ROW EXECUTE FUNCTION write_history();
CREATE OR REPLACE TRIGGER z_no_delete BEFORE DELETE ON laminate_attributes FOR EACH ROW EXECUTE FUNCTION no_change();
CREATE OR REPLACE TRIGGER z_no_truncate BEFORE TRUNCATE ON laminate_attributes FOR EACH STATEMENT EXECUTE FUNCTION no_change();

CREATE OR REPLACE TRIGGER zz_touch BEFORE INSERT OR UPDATE ON edge_band_attributes FOR EACH ROW EXECUTE FUNCTION touch();
CREATE OR REPLACE TRIGGER y_history AFTER INSERT OR UPDATE OR DELETE ON edge_band_attributes FOR EACH ROW EXECUTE FUNCTION write_history();
CREATE OR REPLACE TRIGGER z_no_delete BEFORE DELETE ON edge_band_attributes FOR EACH ROW EXECUTE FUNCTION no_change();
CREATE OR REPLACE TRIGGER z_no_truncate BEFORE TRUNCATE ON edge_band_attributes FOR EACH STATEMENT EXECUTE FUNCTION no_change();

CREATE OR REPLACE TRIGGER zz_touch BEFORE INSERT OR UPDATE ON louver_attributes FOR EACH ROW EXECUTE FUNCTION touch();
CREATE OR REPLACE TRIGGER y_history AFTER INSERT OR UPDATE OR DELETE ON louver_attributes FOR EACH ROW EXECUTE FUNCTION write_history();
CREATE OR REPLACE TRIGGER z_no_delete BEFORE DELETE ON louver_attributes FOR EACH ROW EXECUTE FUNCTION no_change();
CREATE OR REPLACE TRIGGER z_no_truncate BEFORE TRUNCATE ON louver_attributes FOR EACH STATEMENT EXECUTE FUNCTION no_change();

CREATE OR REPLACE TRIGGER zz_touch BEFORE INSERT OR UPDATE ON panel_attributes FOR EACH ROW EXECUTE FUNCTION touch();
CREATE OR REPLACE TRIGGER y_history AFTER INSERT OR UPDATE OR DELETE ON panel_attributes FOR EACH ROW EXECUTE FUNCTION write_history();
CREATE OR REPLACE TRIGGER z_no_delete BEFORE DELETE ON panel_attributes FOR EACH ROW EXECUTE FUNCTION no_change();
CREATE OR REPLACE TRIGGER z_no_truncate BEFORE TRUNCATE ON panel_attributes FOR EACH STATEMENT EXECUTE FUNCTION no_change();

CREATE OR REPLACE TRIGGER zz_touch BEFORE INSERT OR UPDATE ON ply_attributes FOR EACH ROW EXECUTE FUNCTION touch();
CREATE OR REPLACE TRIGGER y_history AFTER INSERT OR UPDATE OR DELETE ON ply_attributes FOR EACH ROW EXECUTE FUNCTION write_history();
CREATE OR REPLACE TRIGGER z_no_delete BEFORE DELETE ON ply_attributes FOR EACH ROW EXECUTE FUNCTION no_change();
CREATE OR REPLACE TRIGGER z_no_truncate BEFORE TRUNCATE ON ply_attributes FOR EACH STATEMENT EXECUTE FUNCTION no_change();

CREATE OR REPLACE TRIGGER zz_touch BEFORE INSERT OR UPDATE ON hardware_attributes FOR EACH ROW EXECUTE FUNCTION touch();
CREATE OR REPLACE TRIGGER y_history AFTER INSERT OR UPDATE OR DELETE ON hardware_attributes FOR EACH ROW EXECUTE FUNCTION write_history();
CREATE OR REPLACE TRIGGER z_no_delete BEFORE DELETE ON hardware_attributes FOR EACH ROW EXECUTE FUNCTION no_change();
CREATE OR REPLACE TRIGGER z_no_truncate BEFORE TRUNCATE ON hardware_attributes FOR EACH STATEMENT EXECUTE FUNCTION no_change();

CREATE OR REPLACE TRIGGER zz_touch BEFORE INSERT OR UPDATE ON moulding_attributes FOR EACH ROW EXECUTE FUNCTION touch();
CREATE OR REPLACE TRIGGER y_history AFTER INSERT OR UPDATE OR DELETE ON moulding_attributes FOR EACH ROW EXECUTE FUNCTION write_history();
CREATE OR REPLACE TRIGGER z_no_delete BEFORE DELETE ON moulding_attributes FOR EACH ROW EXECUTE FUNCTION no_change();
CREATE OR REPLACE TRIGGER z_no_truncate BEFORE TRUNCATE ON moulding_attributes FOR EACH STATEMENT EXECUTE FUNCTION no_change();

CREATE OR REPLACE TRIGGER zz_touch BEFORE INSERT OR UPDATE ON adhesive_attributes FOR EACH ROW EXECUTE FUNCTION touch();
CREATE OR REPLACE TRIGGER y_history AFTER INSERT OR UPDATE OR DELETE ON adhesive_attributes FOR EACH ROW EXECUTE FUNCTION write_history();
CREATE OR REPLACE TRIGGER z_no_delete BEFORE DELETE ON adhesive_attributes FOR EACH ROW EXECUTE FUNCTION no_change();
CREATE OR REPLACE TRIGGER z_no_truncate BEFORE TRUNCATE ON adhesive_attributes FOR EACH STATEMENT EXECUTE FUNCTION no_change();

CREATE OR REPLACE TRIGGER zz_touch BEFORE INSERT OR UPDATE ON flooring_attributes FOR EACH ROW EXECUTE FUNCTION touch();
CREATE OR REPLACE TRIGGER y_history AFTER INSERT OR UPDATE OR DELETE ON flooring_attributes FOR EACH ROW EXECUTE FUNCTION write_history();
CREATE OR REPLACE TRIGGER z_no_delete BEFORE DELETE ON flooring_attributes FOR EACH ROW EXECUTE FUNCTION no_change();
CREATE OR REPLACE TRIGGER z_no_truncate BEFORE TRUNCATE ON flooring_attributes FOR EACH STATEMENT EXECUTE FUNCTION no_change();

CREATE OR REPLACE TRIGGER zz_touch BEFORE INSERT OR UPDATE ON product_recommendations FOR EACH ROW EXECUTE FUNCTION touch();
CREATE OR REPLACE TRIGGER y_history AFTER INSERT OR UPDATE OR DELETE ON product_recommendations FOR EACH ROW EXECUTE FUNCTION write_history();

CREATE OR REPLACE TRIGGER z_no_truncate BEFORE TRUNCATE ON product_recommendations FOR EACH STATEMENT EXECUTE FUNCTION no_change();

CREATE OR REPLACE TRIGGER zz_touch BEFORE INSERT OR UPDATE ON files FOR EACH ROW EXECUTE FUNCTION touch();
CREATE OR REPLACE TRIGGER y_history AFTER INSERT OR UPDATE OR DELETE ON files FOR EACH ROW EXECUTE FUNCTION write_history();
CREATE OR REPLACE TRIGGER z_no_delete BEFORE DELETE ON files FOR EACH ROW EXECUTE FUNCTION no_change();
CREATE OR REPLACE TRIGGER z_no_truncate BEFORE TRUNCATE ON files FOR EACH STATEMENT EXECUTE FUNCTION no_change();

CREATE OR REPLACE TRIGGER zz_touch BEFORE INSERT OR UPDATE ON variant_media FOR EACH ROW EXECUTE FUNCTION touch();
CREATE OR REPLACE TRIGGER y_history AFTER INSERT OR UPDATE OR DELETE ON variant_media FOR EACH ROW EXECUTE FUNCTION write_history();

CREATE OR REPLACE TRIGGER z_no_truncate BEFORE TRUNCATE ON variant_media FOR EACH STATEMENT EXECUTE FUNCTION no_change();

CREATE OR REPLACE TRIGGER zz_touch BEFORE INSERT OR UPDATE ON distributors FOR EACH ROW EXECUTE FUNCTION touch();
CREATE OR REPLACE TRIGGER y_history AFTER INSERT OR UPDATE OR DELETE ON distributors FOR EACH ROW EXECUTE FUNCTION write_history();
CREATE OR REPLACE TRIGGER z_no_delete BEFORE DELETE ON distributors FOR EACH ROW EXECUTE FUNCTION no_change();
CREATE OR REPLACE TRIGGER z_no_truncate BEFORE TRUNCATE ON distributors FOR EACH STATEMENT EXECUTE FUNCTION no_change();

CREATE OR REPLACE TRIGGER zz_touch BEFORE INSERT OR UPDATE ON distributor_brands FOR EACH ROW EXECUTE FUNCTION touch();
CREATE OR REPLACE TRIGGER y_history AFTER INSERT OR UPDATE OR DELETE ON distributor_brands FOR EACH ROW EXECUTE FUNCTION write_history();

CREATE OR REPLACE TRIGGER z_no_truncate BEFORE TRUNCATE ON distributor_brands FOR EACH STATEMENT EXECUTE FUNCTION no_change();

CREATE OR REPLACE TRIGGER zz_touch BEFORE INSERT OR UPDATE ON distributor_rates_dlp FOR EACH ROW EXECUTE FUNCTION touch();
CREATE OR REPLACE TRIGGER y_history AFTER INSERT OR UPDATE OR DELETE ON distributor_rates_dlp FOR EACH ROW EXECUTE FUNCTION write_history();
CREATE OR REPLACE TRIGGER z_no_delete BEFORE DELETE ON distributor_rates_dlp FOR EACH ROW EXECUTE FUNCTION no_change();
CREATE OR REPLACE TRIGGER z_no_truncate BEFORE TRUNCATE ON distributor_rates_dlp FOR EACH STATEMENT EXECUTE FUNCTION no_change();

CREATE OR REPLACE TRIGGER zz_touch BEFORE INSERT OR UPDATE ON price_sheets FOR EACH ROW EXECUTE FUNCTION touch();
CREATE OR REPLACE TRIGGER y_history AFTER INSERT OR UPDATE OR DELETE ON price_sheets FOR EACH ROW EXECUTE FUNCTION write_history();
CREATE OR REPLACE TRIGGER z_no_delete BEFORE DELETE ON price_sheets FOR EACH ROW EXECUTE FUNCTION no_change();
CREATE OR REPLACE TRIGGER z_no_truncate BEFORE TRUNCATE ON price_sheets FOR EACH STATEMENT EXECUTE FUNCTION no_change();

CREATE OR REPLACE TRIGGER zz_touch BEFORE INSERT OR UPDATE ON price_sheet_versions FOR EACH ROW EXECUTE FUNCTION touch();
CREATE OR REPLACE TRIGGER y_history AFTER INSERT OR UPDATE OR DELETE ON price_sheet_versions FOR EACH ROW EXECUTE FUNCTION write_history();
CREATE OR REPLACE TRIGGER z_no_delete BEFORE DELETE ON price_sheet_versions FOR EACH ROW EXECUTE FUNCTION no_change();
CREATE OR REPLACE TRIGGER z_no_truncate BEFORE TRUNCATE ON price_sheet_versions FOR EACH STATEMENT EXECUTE FUNCTION no_change();

CREATE OR REPLACE TRIGGER zz_touch BEFORE INSERT OR UPDATE ON price_sheet_brand_distributors FOR EACH ROW EXECUTE FUNCTION touch();
CREATE OR REPLACE TRIGGER y_history AFTER INSERT OR UPDATE OR DELETE ON price_sheet_brand_distributors FOR EACH ROW EXECUTE FUNCTION write_history();

CREATE OR REPLACE TRIGGER z_no_truncate BEFORE TRUNCATE ON price_sheet_brand_distributors FOR EACH STATEMENT EXECUTE FUNCTION no_change();

CREATE OR REPLACE TRIGGER zz_touch BEFORE INSERT OR UPDATE ON price_rules FOR EACH ROW EXECUTE FUNCTION touch();
CREATE OR REPLACE TRIGGER y_history AFTER INSERT OR UPDATE OR DELETE ON price_rules FOR EACH ROW EXECUTE FUNCTION write_history();

CREATE OR REPLACE TRIGGER z_no_truncate BEFORE TRUNCATE ON price_rules FOR EACH STATEMENT EXECUTE FUNCTION no_change();

CREATE OR REPLACE TRIGGER zz_touch BEFORE INSERT OR UPDATE ON price_sheet_items FOR EACH ROW EXECUTE FUNCTION touch();
CREATE OR REPLACE TRIGGER y_history AFTER INSERT OR UPDATE OR DELETE ON price_sheet_items FOR EACH ROW EXECUTE FUNCTION write_history();

CREATE OR REPLACE TRIGGER z_no_truncate BEFORE TRUNCATE ON price_sheet_items FOR EACH STATEMENT EXECUTE FUNCTION no_change();

CREATE OR REPLACE TRIGGER zz_touch BEFORE INSERT OR UPDATE ON price_sheet_assignments FOR EACH ROW EXECUTE FUNCTION touch();
CREATE OR REPLACE TRIGGER y_history AFTER INSERT OR UPDATE OR DELETE ON price_sheet_assignments FOR EACH ROW EXECUTE FUNCTION write_history();
CREATE OR REPLACE TRIGGER z_no_delete BEFORE DELETE ON price_sheet_assignments FOR EACH ROW EXECUTE FUNCTION no_change();
CREATE OR REPLACE TRIGGER z_no_truncate BEFORE TRUNCATE ON price_sheet_assignments FOR EACH STATEMENT EXECUTE FUNCTION no_change();

CREATE OR REPLACE TRIGGER zz_touch BEFORE INSERT OR UPDATE ON customers FOR EACH ROW EXECUTE FUNCTION touch();
CREATE OR REPLACE TRIGGER y_history AFTER INSERT OR UPDATE OR DELETE ON customers FOR EACH ROW EXECUTE FUNCTION write_history();
CREATE OR REPLACE TRIGGER z_no_delete BEFORE DELETE ON customers FOR EACH ROW EXECUTE FUNCTION no_change();
CREATE OR REPLACE TRIGGER z_no_truncate BEFORE TRUNCATE ON customers FOR EACH STATEMENT EXECUTE FUNCTION no_change();

CREATE OR REPLACE TRIGGER zz_touch BEFORE INSERT OR UPDATE ON requirements FOR EACH ROW EXECUTE FUNCTION touch();
CREATE OR REPLACE TRIGGER y_history AFTER INSERT OR UPDATE OR DELETE ON requirements FOR EACH ROW EXECUTE FUNCTION write_history();
CREATE OR REPLACE TRIGGER z_no_delete BEFORE DELETE ON requirements FOR EACH ROW EXECUTE FUNCTION no_change();
CREATE OR REPLACE TRIGGER z_no_truncate BEFORE TRUNCATE ON requirements FOR EACH STATEMENT EXECUTE FUNCTION no_change();

CREATE OR REPLACE TRIGGER zz_touch BEFORE INSERT OR UPDATE ON requirement_items FOR EACH ROW EXECUTE FUNCTION touch();
CREATE OR REPLACE TRIGGER y_history AFTER INSERT OR UPDATE OR DELETE ON requirement_items FOR EACH ROW EXECUTE FUNCTION write_history();

CREATE OR REPLACE TRIGGER z_no_truncate BEFORE TRUNCATE ON requirement_items FOR EACH STATEMENT EXECUTE FUNCTION no_change();

CREATE OR REPLACE TRIGGER zz_touch BEFORE INSERT OR UPDATE ON requirement_line_overrides FOR EACH ROW EXECUTE FUNCTION touch();
CREATE OR REPLACE TRIGGER y_history AFTER INSERT OR UPDATE OR DELETE ON requirement_line_overrides FOR EACH ROW EXECUTE FUNCTION write_history();

CREATE OR REPLACE TRIGGER z_no_truncate BEFORE TRUNCATE ON requirement_line_overrides FOR EACH STATEMENT EXECUTE FUNCTION no_change();

CREATE OR REPLACE TRIGGER zz_touch BEFORE INSERT OR UPDATE ON stock_checks FOR EACH ROW EXECUTE FUNCTION touch();
CREATE OR REPLACE TRIGGER y_history AFTER INSERT OR UPDATE OR DELETE ON stock_checks FOR EACH ROW EXECUTE FUNCTION write_history();
CREATE OR REPLACE TRIGGER z_no_delete BEFORE DELETE ON stock_checks FOR EACH ROW EXECUTE FUNCTION no_change();
CREATE OR REPLACE TRIGGER z_no_truncate BEFORE TRUNCATE ON stock_checks FOR EACH STATEMENT EXECUTE FUNCTION no_change();

CREATE OR REPLACE TRIGGER zz_touch BEFORE INSERT OR UPDATE ON stock_check_lines FOR EACH ROW EXECUTE FUNCTION touch();
CREATE OR REPLACE TRIGGER y_history AFTER INSERT OR UPDATE OR DELETE ON stock_check_lines FOR EACH ROW EXECUTE FUNCTION write_history();
CREATE OR REPLACE TRIGGER z_no_delete BEFORE DELETE ON stock_check_lines FOR EACH ROW EXECUTE FUNCTION no_change();
CREATE OR REPLACE TRIGGER z_no_truncate BEFORE TRUNCATE ON stock_check_lines FOR EACH STATEMENT EXECUTE FUNCTION no_change();

CREATE OR REPLACE TRIGGER zz_touch BEFORE INSERT OR UPDATE ON proformas FOR EACH ROW EXECUTE FUNCTION touch();
CREATE OR REPLACE TRIGGER y_history AFTER INSERT OR UPDATE OR DELETE ON proformas FOR EACH ROW EXECUTE FUNCTION write_history();
CREATE OR REPLACE TRIGGER z_no_delete BEFORE DELETE ON proformas FOR EACH ROW EXECUTE FUNCTION no_change();
CREATE OR REPLACE TRIGGER z_no_truncate BEFORE TRUNCATE ON proformas FOR EACH STATEMENT EXECUTE FUNCTION no_change();

CREATE OR REPLACE TRIGGER zz_touch BEFORE INSERT OR UPDATE ON proforma_lines FOR EACH ROW EXECUTE FUNCTION touch();
CREATE OR REPLACE TRIGGER y_history AFTER INSERT OR UPDATE OR DELETE ON proforma_lines FOR EACH ROW EXECUTE FUNCTION write_history();
CREATE OR REPLACE TRIGGER z_no_delete BEFORE DELETE ON proforma_lines FOR EACH ROW EXECUTE FUNCTION no_change();
CREATE OR REPLACE TRIGGER z_no_truncate BEFORE TRUNCATE ON proforma_lines FOR EACH STATEMENT EXECUTE FUNCTION no_change();

CREATE OR REPLACE TRIGGER zz_touch BEFORE INSERT OR UPDATE ON direct_docs FOR EACH ROW EXECUTE FUNCTION touch();
CREATE OR REPLACE TRIGGER y_history AFTER INSERT OR UPDATE OR DELETE ON direct_docs FOR EACH ROW EXECUTE FUNCTION write_history();
CREATE OR REPLACE TRIGGER z_no_delete BEFORE DELETE ON direct_docs FOR EACH ROW EXECUTE FUNCTION no_change();
CREATE OR REPLACE TRIGGER z_no_truncate BEFORE TRUNCATE ON direct_docs FOR EACH STATEMENT EXECUTE FUNCTION no_change();

CREATE OR REPLACE TRIGGER zz_touch BEFORE INSERT OR UPDATE ON direct_lines FOR EACH ROW EXECUTE FUNCTION touch();
CREATE OR REPLACE TRIGGER y_history AFTER INSERT OR UPDATE OR DELETE ON direct_lines FOR EACH ROW EXECUTE FUNCTION write_history();

CREATE OR REPLACE TRIGGER z_no_truncate BEFORE TRUNCATE ON direct_lines FOR EACH STATEMENT EXECUTE FUNCTION no_change();

CREATE OR REPLACE TRIGGER zz_touch BEFORE INSERT OR UPDATE ON payments FOR EACH ROW EXECUTE FUNCTION touch();
CREATE OR REPLACE TRIGGER y_history AFTER INSERT OR UPDATE OR DELETE ON payments FOR EACH ROW EXECUTE FUNCTION write_history();
CREATE OR REPLACE TRIGGER z_no_delete BEFORE DELETE ON payments FOR EACH ROW EXECUTE FUNCTION no_change();
CREATE OR REPLACE TRIGGER z_no_truncate BEFORE TRUNCATE ON payments FOR EACH STATEMENT EXECUTE FUNCTION no_change();

CREATE OR REPLACE TRIGGER zz_touch BEFORE INSERT OR UPDATE ON orders FOR EACH ROW EXECUTE FUNCTION touch();
CREATE OR REPLACE TRIGGER y_history AFTER INSERT OR UPDATE OR DELETE ON orders FOR EACH ROW EXECUTE FUNCTION write_history();
CREATE OR REPLACE TRIGGER z_no_delete BEFORE DELETE ON orders FOR EACH ROW EXECUTE FUNCTION no_change();
CREATE OR REPLACE TRIGGER z_no_truncate BEFORE TRUNCATE ON orders FOR EACH STATEMENT EXECUTE FUNCTION no_change();

CREATE OR REPLACE TRIGGER zz_touch BEFORE INSERT OR UPDATE ON order_lines FOR EACH ROW EXECUTE FUNCTION touch();
CREATE OR REPLACE TRIGGER y_history AFTER INSERT OR UPDATE OR DELETE ON order_lines FOR EACH ROW EXECUTE FUNCTION write_history();
CREATE OR REPLACE TRIGGER z_no_delete BEFORE DELETE ON order_lines FOR EACH ROW EXECUTE FUNCTION no_change();
CREATE OR REPLACE TRIGGER z_no_truncate BEFORE TRUNCATE ON order_lines FOR EACH STATEMENT EXECUTE FUNCTION no_change();

CREATE OR REPLACE TRIGGER zz_touch BEFORE INSERT OR UPDATE ON order_change_requests FOR EACH ROW EXECUTE FUNCTION touch();
CREATE OR REPLACE TRIGGER y_history AFTER INSERT OR UPDATE OR DELETE ON order_change_requests FOR EACH ROW EXECUTE FUNCTION write_history();
CREATE OR REPLACE TRIGGER z_no_delete BEFORE DELETE ON order_change_requests FOR EACH ROW EXECUTE FUNCTION no_change();
CREATE OR REPLACE TRIGGER z_no_truncate BEFORE TRUNCATE ON order_change_requests FOR EACH STATEMENT EXECUTE FUNCTION no_change();

CREATE OR REPLACE TRIGGER zz_touch BEFORE INSERT OR UPDATE ON dispatches FOR EACH ROW EXECUTE FUNCTION touch();
CREATE OR REPLACE TRIGGER y_history AFTER INSERT OR UPDATE OR DELETE ON dispatches FOR EACH ROW EXECUTE FUNCTION write_history();
CREATE OR REPLACE TRIGGER z_no_delete BEFORE DELETE ON dispatches FOR EACH ROW EXECUTE FUNCTION no_change();
CREATE OR REPLACE TRIGGER z_no_truncate BEFORE TRUNCATE ON dispatches FOR EACH STATEMENT EXECUTE FUNCTION no_change();

CREATE OR REPLACE TRIGGER zz_touch BEFORE INSERT OR UPDATE ON dispatch_lines FOR EACH ROW EXECUTE FUNCTION touch();
CREATE OR REPLACE TRIGGER y_history AFTER INSERT OR UPDATE OR DELETE ON dispatch_lines FOR EACH ROW EXECUTE FUNCTION write_history();
CREATE OR REPLACE TRIGGER z_no_delete BEFORE DELETE ON dispatch_lines FOR EACH ROW EXECUTE FUNCTION no_change();
CREATE OR REPLACE TRIGGER z_no_truncate BEFORE TRUNCATE ON dispatch_lines FOR EACH STATEMENT EXECUTE FUNCTION no_change();

CREATE OR REPLACE TRIGGER zz_touch BEFORE INSERT OR UPDATE ON order_returns FOR EACH ROW EXECUTE FUNCTION touch();
CREATE OR REPLACE TRIGGER y_history AFTER INSERT OR UPDATE OR DELETE ON order_returns FOR EACH ROW EXECUTE FUNCTION write_history();
CREATE OR REPLACE TRIGGER z_no_delete BEFORE DELETE ON order_returns FOR EACH ROW EXECUTE FUNCTION no_change();
CREATE OR REPLACE TRIGGER z_no_truncate BEFORE TRUNCATE ON order_returns FOR EACH STATEMENT EXECUTE FUNCTION no_change();

CREATE OR REPLACE TRIGGER zz_touch BEFORE INSERT OR UPDATE ON order_replacements FOR EACH ROW EXECUTE FUNCTION touch();
CREATE OR REPLACE TRIGGER y_history AFTER INSERT OR UPDATE OR DELETE ON order_replacements FOR EACH ROW EXECUTE FUNCTION write_history();
CREATE OR REPLACE TRIGGER z_no_delete BEFORE DELETE ON order_replacements FOR EACH ROW EXECUTE FUNCTION no_change();
CREATE OR REPLACE TRIGGER z_no_truncate BEFORE TRUNCATE ON order_replacements FOR EACH STATEMENT EXECUTE FUNCTION no_change();

CREATE OR REPLACE TRIGGER zz_touch BEFORE INSERT OR UPDATE ON number_formats FOR EACH ROW EXECUTE FUNCTION touch();
CREATE OR REPLACE TRIGGER y_history AFTER INSERT OR UPDATE OR DELETE ON number_formats FOR EACH ROW EXECUTE FUNCTION write_history();
CREATE OR REPLACE TRIGGER z_no_delete BEFORE DELETE ON number_formats FOR EACH ROW EXECUTE FUNCTION no_change();
CREATE OR REPLACE TRIGGER z_no_truncate BEFORE TRUNCATE ON number_formats FOR EACH STATEMENT EXECUTE FUNCTION no_change();

CREATE OR REPLACE TRIGGER zz_touch BEFORE INSERT OR UPDATE ON number_counters FOR EACH ROW EXECUTE FUNCTION touch();
CREATE OR REPLACE TRIGGER y_history AFTER INSERT OR UPDATE OR DELETE ON number_counters FOR EACH ROW EXECUTE FUNCTION write_history();
CREATE OR REPLACE TRIGGER z_no_delete BEFORE DELETE ON number_counters FOR EACH ROW EXECUTE FUNCTION no_change();
CREATE OR REPLACE TRIGGER z_no_truncate BEFORE TRUNCATE ON number_counters FOR EACH STATEMENT EXECUTE FUNCTION no_change();

CREATE OR REPLACE TRIGGER zz_touch BEFORE INSERT OR UPDATE ON invoices FOR EACH ROW EXECUTE FUNCTION touch();
CREATE OR REPLACE TRIGGER y_history AFTER INSERT OR UPDATE OR DELETE ON invoices FOR EACH ROW EXECUTE FUNCTION write_history();
CREATE OR REPLACE TRIGGER z_no_delete BEFORE DELETE ON invoices FOR EACH ROW EXECUTE FUNCTION no_change();
CREATE OR REPLACE TRIGGER z_no_truncate BEFORE TRUNCATE ON invoices FOR EACH STATEMENT EXECUTE FUNCTION no_change();

CREATE OR REPLACE TRIGGER zz_touch BEFORE INSERT OR UPDATE ON invoice_lines FOR EACH ROW EXECUTE FUNCTION touch();
CREATE OR REPLACE TRIGGER y_history AFTER INSERT OR UPDATE OR DELETE ON invoice_lines FOR EACH ROW EXECUTE FUNCTION write_history();
CREATE OR REPLACE TRIGGER z_no_delete BEFORE DELETE ON invoice_lines FOR EACH ROW EXECUTE FUNCTION no_change();
CREATE OR REPLACE TRIGGER z_no_truncate BEFORE TRUNCATE ON invoice_lines FOR EACH STATEMENT EXECUTE FUNCTION no_change();

CREATE OR REPLACE TRIGGER zz_touch BEFORE INSERT OR UPDATE ON credit_notes FOR EACH ROW EXECUTE FUNCTION touch();
CREATE OR REPLACE TRIGGER y_history AFTER INSERT OR UPDATE OR DELETE ON credit_notes FOR EACH ROW EXECUTE FUNCTION write_history();
CREATE OR REPLACE TRIGGER z_no_delete BEFORE DELETE ON credit_notes FOR EACH ROW EXECUTE FUNCTION no_change();
CREATE OR REPLACE TRIGGER z_no_truncate BEFORE TRUNCATE ON credit_notes FOR EACH STATEMENT EXECUTE FUNCTION no_change();

CREATE OR REPLACE TRIGGER zz_touch BEFORE INSERT OR UPDATE ON refunds FOR EACH ROW EXECUTE FUNCTION touch();
CREATE OR REPLACE TRIGGER y_history AFTER INSERT OR UPDATE OR DELETE ON refunds FOR EACH ROW EXECUTE FUNCTION write_history();
CREATE OR REPLACE TRIGGER z_no_delete BEFORE DELETE ON refunds FOR EACH ROW EXECUTE FUNCTION no_change();
CREATE OR REPLACE TRIGGER z_no_truncate BEFORE TRUNCATE ON refunds FOR EACH STATEMENT EXECUTE FUNCTION no_change();

CREATE OR REPLACE TRIGGER zz_touch BEFORE INSERT OR UPDATE ON distributor_remittances FOR EACH ROW EXECUTE FUNCTION touch();
CREATE OR REPLACE TRIGGER y_history AFTER INSERT OR UPDATE OR DELETE ON distributor_remittances FOR EACH ROW EXECUTE FUNCTION write_history();
CREATE OR REPLACE TRIGGER z_no_delete BEFORE DELETE ON distributor_remittances FOR EACH ROW EXECUTE FUNCTION no_change();
CREATE OR REPLACE TRIGGER z_no_truncate BEFORE TRUNCATE ON distributor_remittances FOR EACH STATEMENT EXECUTE FUNCTION no_change();

CREATE OR REPLACE TRIGGER zz_touch BEFORE INSERT OR UPDATE ON settlements FOR EACH ROW EXECUTE FUNCTION touch();
CREATE OR REPLACE TRIGGER y_history AFTER INSERT OR UPDATE OR DELETE ON settlements FOR EACH ROW EXECUTE FUNCTION write_history();
CREATE OR REPLACE TRIGGER z_no_delete BEFORE DELETE ON settlements FOR EACH ROW EXECUTE FUNCTION no_change();
CREATE OR REPLACE TRIGGER z_no_truncate BEFORE TRUNCATE ON settlements FOR EACH STATEMENT EXECUTE FUNCTION no_change();

CREATE OR REPLACE TRIGGER zz_touch BEFORE INSERT OR UPDATE ON settlement_orders FOR EACH ROW EXECUTE FUNCTION touch();
CREATE OR REPLACE TRIGGER y_history AFTER INSERT OR UPDATE OR DELETE ON settlement_orders FOR EACH ROW EXECUTE FUNCTION write_history();
CREATE OR REPLACE TRIGGER z_no_delete BEFORE DELETE ON settlement_orders FOR EACH ROW EXECUTE FUNCTION no_change();
CREATE OR REPLACE TRIGGER z_no_truncate BEFORE TRUNCATE ON settlement_orders FOR EACH STATEMENT EXECUTE FUNCTION no_change();

CREATE OR REPLACE TRIGGER zz_touch BEFORE INSERT OR UPDATE ON messages FOR EACH ROW EXECUTE FUNCTION touch();
CREATE OR REPLACE TRIGGER y_history AFTER INSERT OR UPDATE OR DELETE ON messages FOR EACH ROW EXECUTE FUNCTION write_history();
CREATE OR REPLACE TRIGGER z_no_delete BEFORE DELETE ON messages FOR EACH ROW EXECUTE FUNCTION no_change();
CREATE OR REPLACE TRIGGER z_no_truncate BEFORE TRUNCATE ON messages FOR EACH STATEMENT EXECUTE FUNCTION no_change();
--> statement-breakpoint
CREATE OR REPLACE TRIGGER a_rules BEFORE INSERT OR UPDATE ON company_profile FOR EACH ROW EXECUTE FUNCTION company_rules();
CREATE OR REPLACE TRIGGER a_rules BEFORE INSERT OR UPDATE ON accounts FOR EACH ROW EXECUTE FUNCTION accounts_rules();

DROP TRIGGER IF EXISTS z_sheet ON accounts;
CREATE CONSTRAINT TRIGGER z_sheet AFTER INSERT OR UPDATE OF status ON accounts DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION partner_has_sheet();
CREATE OR REPLACE TRIGGER a_rules BEFORE INSERT OR UPDATE ON admins FOR EACH ROW EXECUTE FUNCTION role_rows_rules();
CREATE OR REPLACE TRIGGER a_rules BEFORE INSERT OR UPDATE ON partners FOR EACH ROW EXECUTE FUNCTION role_rows_rules();
CREATE OR REPLACE TRIGGER a_rules BEFORE INSERT OR UPDATE ON partner_bank_accounts FOR EACH ROW EXECUTE FUNCTION bank_rules();
CREATE OR REPLACE TRIGGER a_rules BEFORE UPDATE ON products FOR EACH ROW EXECUTE FUNCTION products_rules();
CREATE OR REPLACE TRIGGER a_rules BEFORE UPDATE ON product_variants FOR EACH ROW EXECUTE FUNCTION variants_row_rules();

DROP TRIGGER IF EXISTS z_finish ON product_variants;
CREATE CONSTRAINT TRIGGER z_finish AFTER INSERT OR UPDATE OF status, is_main ON product_variants DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION variant_finish();

DROP TRIGGER IF EXISTS z_finish ON laminate_attributes;
CREATE CONSTRAINT TRIGGER z_finish AFTER INSERT OR UPDATE ON laminate_attributes DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION variant_finish();

DROP TRIGGER IF EXISTS z_finish ON edge_band_attributes;
CREATE CONSTRAINT TRIGGER z_finish AFTER INSERT OR UPDATE ON edge_band_attributes DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION variant_finish();

DROP TRIGGER IF EXISTS z_finish ON louver_attributes;
CREATE CONSTRAINT TRIGGER z_finish AFTER INSERT OR UPDATE ON louver_attributes DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION variant_finish();

DROP TRIGGER IF EXISTS z_finish ON panel_attributes;
CREATE CONSTRAINT TRIGGER z_finish AFTER INSERT OR UPDATE ON panel_attributes DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION variant_finish();

DROP TRIGGER IF EXISTS z_finish ON ply_attributes;
CREATE CONSTRAINT TRIGGER z_finish AFTER INSERT OR UPDATE ON ply_attributes DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION variant_finish();

DROP TRIGGER IF EXISTS z_finish ON hardware_attributes;
CREATE CONSTRAINT TRIGGER z_finish AFTER INSERT OR UPDATE ON hardware_attributes DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION variant_finish();

DROP TRIGGER IF EXISTS z_finish ON moulding_attributes;
CREATE CONSTRAINT TRIGGER z_finish AFTER INSERT OR UPDATE ON moulding_attributes DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION variant_finish();

DROP TRIGGER IF EXISTS z_finish ON adhesive_attributes;
CREATE CONSTRAINT TRIGGER z_finish AFTER INSERT OR UPDATE ON adhesive_attributes DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION variant_finish();

DROP TRIGGER IF EXISTS z_finish ON flooring_attributes;
CREATE CONSTRAINT TRIGGER z_finish AFTER INSERT OR UPDATE ON flooring_attributes DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION variant_finish();
CREATE OR REPLACE TRIGGER a_rules BEFORE UPDATE ON price_sheets FOR EACH ROW EXECUTE FUNCTION sheet_rules();
CREATE OR REPLACE TRIGGER a_rules BEFORE INSERT OR UPDATE ON price_sheet_versions FOR EACH ROW EXECUTE FUNCTION versions_rules();
CREATE OR REPLACE TRIGGER a_draft BEFORE INSERT OR UPDATE OR DELETE ON price_sheet_brand_distributors FOR EACH ROW EXECUTE FUNCTION draft_only();
CREATE OR REPLACE TRIGGER a_draft BEFORE INSERT OR UPDATE OR DELETE ON price_rules FOR EACH ROW EXECUTE FUNCTION draft_only();
CREATE OR REPLACE TRIGGER b_column BEFORE INSERT OR UPDATE ON price_rules FOR EACH ROW EXECUTE FUNCTION price_rule_column();
CREATE OR REPLACE TRIGGER a_draft BEFORE INSERT OR UPDATE OR DELETE ON price_sheet_items FOR EACH ROW EXECUTE FUNCTION draft_only();
CREATE OR REPLACE TRIGGER a_rules BEFORE INSERT OR UPDATE ON price_sheet_assignments FOR EACH ROW EXECUTE FUNCTION assignment_rules();

DROP TRIGGER IF EXISTS z_sheet ON price_sheet_assignments;
CREATE CONSTRAINT TRIGGER z_sheet AFTER UPDATE OF ended_at ON price_sheet_assignments DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION partner_has_sheet();
CREATE OR REPLACE TRIGGER a_rules BEFORE INSERT OR UPDATE ON requirements FOR EACH ROW EXECUTE FUNCTION requirements_rules();
CREATE OR REPLACE TRIGGER b_void AFTER UPDATE ON requirements FOR EACH ROW EXECUTE FUNCTION requirements_void();
CREATE OR REPLACE TRIGGER a_rules BEFORE INSERT OR UPDATE OR DELETE ON requirement_items FOR EACH ROW EXECUTE FUNCTION requirement_items_rules();
CREATE OR REPLACE TRIGGER b_price AFTER INSERT OR UPDATE ON requirement_items FOR EACH ROW EXECUTE FUNCTION requirement_items_price();
CREATE OR REPLACE TRIGGER a_rules BEFORE INSERT OR UPDATE OR DELETE ON requirement_line_overrides FOR EACH ROW EXECUTE FUNCTION override_rules();
CREATE OR REPLACE TRIGGER a_rules BEFORE UPDATE ON stock_checks FOR EACH ROW EXECUTE FUNCTION checks_rules();
CREATE OR REPLACE TRIGGER a_start BEFORE INSERT ON stock_checks FOR EACH ROW EXECUTE FUNCTION checks_start();
CREATE OR REPLACE TRIGGER b_fill AFTER INSERT ON stock_checks FOR EACH ROW EXECUTE FUNCTION checks_fill();
CREATE OR REPLACE TRIGGER a_inside BEFORE INSERT ON stock_check_lines FOR EACH ROW EXECUTE FUNCTION need_inside();
CREATE OR REPLACE TRIGGER a_rules BEFORE UPDATE ON stock_check_lines FOR EACH ROW EXECUTE FUNCTION check_lines_rules();
CREATE OR REPLACE TRIGGER b_after AFTER UPDATE ON stock_check_lines FOR EACH ROW EXECUTE FUNCTION check_lines_after();
CREATE OR REPLACE TRIGGER a_rules BEFORE UPDATE ON proformas FOR EACH ROW EXECUTE FUNCTION proforma_rules();
CREATE OR REPLACE TRIGGER a_start BEFORE INSERT ON proformas FOR EACH ROW EXECUTE FUNCTION proforma_start();
CREATE OR REPLACE TRIGGER b_fill AFTER INSERT ON proformas FOR EACH ROW EXECUTE FUNCTION proforma_fill();
CREATE OR REPLACE TRIGGER b_unlock AFTER UPDATE ON proformas FOR EACH ROW EXECUTE FUNCTION proforma_unlock();
CREATE OR REPLACE TRIGGER a_inside BEFORE INSERT ON proforma_lines FOR EACH ROW EXECUTE FUNCTION need_inside();
CREATE OR REPLACE TRIGGER z_no_change BEFORE UPDATE ON proforma_lines FOR EACH ROW EXECUTE FUNCTION no_change();
CREATE OR REPLACE TRIGGER a_rules BEFORE INSERT OR UPDATE ON direct_docs FOR EACH ROW EXECUTE FUNCTION direct_rules();
CREATE OR REPLACE TRIGGER b_after AFTER INSERT OR UPDATE ON direct_docs FOR EACH ROW EXECUTE FUNCTION direct_after();
CREATE OR REPLACE TRIGGER a_rules BEFORE INSERT OR UPDATE OR DELETE ON direct_lines FOR EACH ROW EXECUTE FUNCTION direct_line_rules();
CREATE OR REPLACE TRIGGER a_rules BEFORE UPDATE ON payments FOR EACH ROW EXECUTE FUNCTION payment_rules();
CREATE OR REPLACE TRIGGER a_start BEFORE INSERT ON payments FOR EACH ROW EXECUTE FUNCTION payment_start();
CREATE OR REPLACE TRIGGER b_after AFTER UPDATE ON payments FOR EACH ROW EXECUTE FUNCTION payment_after();
CREATE OR REPLACE TRIGGER a_inside BEFORE INSERT ON orders FOR EACH ROW EXECUTE FUNCTION need_inside();
CREATE OR REPLACE TRIGGER a_rules BEFORE UPDATE ON orders FOR EACH ROW EXECUTE FUNCTION orders_rules();
CREATE OR REPLACE TRIGGER a_inside BEFORE INSERT OR UPDATE ON order_lines FOR EACH ROW EXECUTE FUNCTION need_inside();
CREATE OR REPLACE TRIGGER a_rules BEFORE INSERT OR UPDATE ON order_change_requests FOR EACH ROW EXECUTE FUNCTION change_request_rules();
CREATE OR REPLACE TRIGGER a_rules BEFORE INSERT OR UPDATE ON dispatches FOR EACH ROW EXECUTE FUNCTION dispatch_rules();
CREATE OR REPLACE TRIGGER a_add BEFORE INSERT ON dispatch_lines FOR EACH ROW EXECUTE FUNCTION dispatch_line_add();
CREATE OR REPLACE TRIGGER z_no_change BEFORE UPDATE ON dispatch_lines FOR EACH ROW EXECUTE FUNCTION no_change();
CREATE OR REPLACE TRIGGER a_add BEFORE INSERT ON order_returns FOR EACH ROW EXECUTE FUNCTION return_add();
CREATE OR REPLACE TRIGGER z_no_change BEFORE UPDATE ON order_returns FOR EACH ROW EXECUTE FUNCTION no_change();
CREATE OR REPLACE TRIGGER a_rules BEFORE INSERT OR UPDATE ON order_replacements FOR EACH ROW EXECUTE FUNCTION replacement_rules();
CREATE OR REPLACE TRIGGER a_inside BEFORE INSERT ON invoices FOR EACH ROW EXECUTE FUNCTION need_inside();
CREATE OR REPLACE TRIGGER z_no_change BEFORE UPDATE ON invoices FOR EACH ROW EXECUTE FUNCTION no_change();
CREATE OR REPLACE TRIGGER a_inside BEFORE INSERT ON invoice_lines FOR EACH ROW EXECUTE FUNCTION need_inside();
CREATE OR REPLACE TRIGGER z_no_change BEFORE UPDATE ON invoice_lines FOR EACH ROW EXECUTE FUNCTION no_change();
CREATE OR REPLACE TRIGGER a_inside BEFORE INSERT ON credit_notes FOR EACH ROW EXECUTE FUNCTION need_inside();
CREATE OR REPLACE TRIGGER z_no_change BEFORE UPDATE ON credit_notes FOR EACH ROW EXECUTE FUNCTION no_change();
CREATE OR REPLACE TRIGGER a_rules BEFORE INSERT OR UPDATE ON refunds FOR EACH ROW EXECUTE FUNCTION refund_rules();
CREATE OR REPLACE TRIGGER b_credit AFTER UPDATE ON refunds FOR EACH ROW EXECUTE FUNCTION make_credit_note();
CREATE OR REPLACE TRIGGER a_rules BEFORE INSERT OR UPDATE ON distributor_remittances FOR EACH ROW EXECUTE FUNCTION remittance_rules();
CREATE OR REPLACE TRIGGER a_rules BEFORE INSERT OR UPDATE ON settlements FOR EACH ROW EXECUTE FUNCTION settlement_rules();
CREATE OR REPLACE TRIGGER a_rules BEFORE INSERT OR UPDATE ON settlement_orders FOR EACH ROW EXECUTE FUNCTION settlement_order_rules();
--> statement-breakpoint
DROP INDEX IF EXISTS adhesive_attributes_once;
    CREATE UNIQUE INDEX adhesive_attributes_once ON adhesive_attributes (product_id, pack_size) NULLS NOT DISTINCT WHERE complete;
--> statement-breakpoint
DROP INDEX IF EXISTS edge_band_attributes_once;
    CREATE UNIQUE INDEX edge_band_attributes_once ON edge_band_attributes (product_id, width_mm, thickness_mm, roll_length_mm, finish, colour_family, texture, material, pre_glued, lower(colour_name)) NULLS NOT DISTINCT WHERE complete;
--> statement-breakpoint
DROP INDEX IF EXISTS flooring_attributes_once;
    CREATE UNIQUE INDEX flooring_attributes_once ON flooring_attributes (product_id, dimensions, thickness_mm, finish, colour_family, texture, wear_layer_mm, pieces_per_pack, lower(colour_name)) NULLS NOT DISTINCT WHERE complete;
--> statement-breakpoint
DROP INDEX IF EXISTS hardware_attributes_once;
    CREATE UNIQUE INDEX hardware_attributes_once ON hardware_attributes (product_id, size, finish, pieces_per_pack) NULLS NOT DISTINCT WHERE complete;
--> statement-breakpoint
DROP INDEX IF EXISTS laminate_attributes_once;
    CREATE UNIQUE INDEX laminate_attributes_once ON laminate_attributes (product_id, type, dimensions, thickness_mm, colour_family, texture, finish, material, lower(colour_name)) NULLS NOT DISTINCT WHERE complete;
--> statement-breakpoint
DROP INDEX IF EXISTS louver_attributes_once;
    CREATE UNIQUE INDEX louver_attributes_once ON louver_attributes (product_id, type, dimensions, thickness_mm, finish, colour_family, texture, pieces_per_pack, lower(colour_name)) NULLS NOT DISTINCT WHERE complete;
--> statement-breakpoint
DROP INDEX IF EXISTS moulding_attributes_once;
    CREATE UNIQUE INDEX moulding_attributes_once ON moulding_attributes (product_id, dimensions, thickness_mm, finish) NULLS NOT DISTINCT WHERE complete;
--> statement-breakpoint
DROP INDEX IF EXISTS panel_attributes_once;
    CREATE UNIQUE INDEX panel_attributes_once ON panel_attributes (product_id, type, dimensions, thickness_mm, finish, colour_family, texture, backing, pieces_per_pack, decorated_sides, lower(colour_name)) NULLS NOT DISTINCT WHERE complete;
--> statement-breakpoint
DROP INDEX IF EXISTS ply_attributes_once;
    CREATE UNIQUE INDEX ply_attributes_once ON ply_attributes (product_id, type, dimensions, thickness_mm, grade, decorated_sides) NULLS NOT DISTINCT WHERE complete;
--> statement-breakpoint
INSERT INTO states (code, name) VALUES
    ('01', 'Jammu and Kashmir'),
    ('02', 'Himachal Pradesh'),
    ('03', 'Punjab'),
    ('04', 'Chandigarh'),
    ('05', 'Uttarakhand'),
    ('06', 'Haryana'),
    ('07', 'Delhi'),
    ('08', 'Rajasthan'),
    ('09', 'Uttar Pradesh'),
    ('10', 'Bihar'),
    ('11', 'Sikkim'),
    ('12', 'Arunachal Pradesh'),
    ('13', 'Nagaland'),
    ('14', 'Manipur'),
    ('15', 'Mizoram'),
    ('16', 'Tripura'),
    ('17', 'Meghalaya'),
    ('18', 'Assam'),
    ('19', 'West Bengal'),
    ('20', 'Jharkhand'),
    ('21', 'Odisha'),
    ('22', 'Chhattisgarh'),
    ('23', 'Madhya Pradesh'),
    ('24', 'Gujarat'),
    ('26', 'Dadra and Nagar Haveli and Daman and Diu'),
    ('27', 'Maharashtra'),
    ('29', 'Karnataka'),
    ('30', 'Goa'),
    ('31', 'Lakshadweep'),
    ('32', 'Kerala'),
    ('33', 'Tamil Nadu'),
    ('34', 'Puducherry'),
    ('35', 'Andaman and Nicobar Islands'),
    ('36', 'Telangana'),
    ('37', 'Andhra Pradesh'),
    ('38', 'Ladakh'),
    ('97', 'Other Territory')
ON CONFLICT (code) DO UPDATE SET name = EXCLUDED.name WHERE states.name IS DISTINCT FROM EXCLUDED.name;

INSERT INTO categories (id, name) OVERRIDING SYSTEM VALUE VALUES
    (1, 'Surfaces'),
    (2, 'Louvers and flutes'),
    (3, 'Wall paneling'),
    (4, 'Ply'),
    (5, 'Hardware'),
    (6, 'More products')
ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name WHERE categories.name IS DISTINCT FROM EXCLUDED.name;
SELECT setval(pg_get_serial_sequence('categories', 'id'), (SELECT max(id) FROM categories));

INSERT INTO product_kinds (id, kind, category_id, attribute_table) OVERRIDING SYSTEM VALUE VALUES
    (1, 'laminate', 1, 'laminate_attributes'),
    (2, 'edge_band', 1, 'edge_band_attributes'),
    (3, 'louver', 2, 'louver_attributes'),
    (4, 'panel', 3, 'panel_attributes'),
    (5, 'ply', 4, 'ply_attributes'),
    (6, 'hardware', 5, 'hardware_attributes'),
    (7, 'moulding', 6, 'moulding_attributes'),
    (8, 'adhesive', 6, 'adhesive_attributes'),
    (9, 'flooring', 6, 'flooring_attributes')
ON CONFLICT (id) DO UPDATE SET kind = EXCLUDED.kind, category_id = EXCLUDED.category_id, attribute_table = EXCLUDED.attribute_table
WHERE (product_kinds.kind, product_kinds.category_id, product_kinds.attribute_table)
      IS DISTINCT FROM (EXCLUDED.kind, EXCLUDED.category_id, EXCLUDED.attribute_table);
SELECT setval(pg_get_serial_sequence('product_kinds', 'id'), (SELECT max(id) FROM product_kinds));

INSERT INTO finish_options (code, name) VALUES
    ('AFX', 'AFX'),
    ('BRL', 'Barrel'),
    ('HDG', 'HD Glosss'),
    ('SAT', 'Satin'),
    ('SUD', 'Suede')
ON CONFLICT (code) DO UPDATE SET name = EXCLUDED.name WHERE finish_options.name IS DISTINCT FROM EXCLUDED.name;

INSERT INTO dimensions_options (code, length_ft, width_ft) VALUES
    ('Standard', 8, 4),
    ('Door Special', 7, 3),
    ('M', 10, 4)
ON CONFLICT (code) DO NOTHING;

INSERT INTO number_formats (kind, prefix) VALUES
    ('invoice', 'INV'),
    ('credit_note', 'CN')
ON CONFLICT (kind) DO UPDATE SET prefix = EXCLUDED.prefix WHERE number_formats.prefix IS DISTINCT FROM EXCLUDED.prefix;
