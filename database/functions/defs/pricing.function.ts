export const pricing = `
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
`;
