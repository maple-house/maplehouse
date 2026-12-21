export const catalogueRules = `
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
`;
