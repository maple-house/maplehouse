export * from "./defs/helpers.function";
export * from "./defs/shared.function";
export * from "./defs/pricing.function";
export * from "./defs/accountsRules.function";
export * from "./defs/catalogueRules.function";
export * from "./defs/requirementsRules.function";
export * from "./defs/salesRules.function";
export * from "./defs/ordersRules.function";

export const limitPartnerBankAccounts = `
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
`;
