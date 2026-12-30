import { INVITE_SECONDS } from "@/constants/AUTH";
import { loadEnvConfig } from "@next/env";
import { eq, sql } from "drizzle-orm";
import { createInterface } from "node:readline/promises";

loadEnvConfig(process.cwd(), process.env.NODE_ENV !== "production");

const main = async () => {
	// Imported here because these files read the env as they load
	const { db } = await import("@/lib/db/postgres");
	const { addInvitedAccount, createInviteLink } = await import("@/lib/auth/invites");
	const { sendInviteNow } = await import("@/lib/mail");
	const { newAccountSchema } = await import("@/lib/schemas/account.schema");
	const { accounts } = await import("@/database");

	const ask = createInterface({ input: process.stdin, output: process.stdout });
	const email = (await ask.question("Email: ")).trim().toLowerCase();

	let [account] = await db
		.select()
		.from(accounts)
		.where(eq(sql`lower(${accounts.email})`, email));
	if (account && account.status !== "invited") throw new Error("This account already exists");

	// An account still waiting for its password only gets a new link
	if (!account) {
		const data = newAccountSchema.parse({
			role: "admin",
			email,
			firstName: await ask.question("First name: "),
			lastName: await ask.question("Last name: "),
			mobile: `+91${(await ask.question("Mobile (10 digits): ")).trim()}`,
		});
		account = await db.transaction((tx) => addInvitedAccount(tx, data));
	}
	ask.close();

	await sendInviteNow(account, await createInviteLink(account));
	console.log(`Done. The link for ${email} works for ${INVITE_SECONDS / 60} minutes.`);
};

main().then(
	() => process.exit(0),
	(error) => {
		console.error(error.cause?.message ?? error.message);
		process.exit(1);
	},
);
