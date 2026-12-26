// shortcut: there is no login yet, so partners see nothing. Read the id from the session when login exists.
// To try it on your computer, put a partner's id in DEV_PARTNER_ID in .env.development
export const currentPartnerId = async () =>
	(process.env.NODE_ENV === "development" && process.env.DEV_PARTNER_ID) || null;
