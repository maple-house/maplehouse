export const partnerBankAccountsLimit = `
    CREATE OR REPLACE TRIGGER partner_bank_accounts_limit
        BEFORE INSERT OR UPDATE OF partner_id ON partner_bank_accounts
        FOR EACH ROW EXECUTE FUNCTION limit_partner_bank_accounts();
`;
