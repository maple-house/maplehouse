export const accountsRules = `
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
`;
