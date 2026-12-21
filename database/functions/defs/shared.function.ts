export const sharedRules = `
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
`;
