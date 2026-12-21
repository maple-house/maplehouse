export const helpers = `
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
`;
