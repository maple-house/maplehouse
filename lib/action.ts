import { z } from "zod";
import { db } from "./db/postgres";
import { currentAccount } from "./auth/viewer";
import { AppError, toAppError } from "./errors";
import { logger } from "./logger";
import { sql } from "drizzle-orm";

type Access = "admin" | "partner" | "any" | "public";

type ActionOptions<S extends z.ZodType, A extends Access, T> = {
	// Shown in the logs like "customer.add"
	name: string;
	// Who may run it. "any" is any signed-in account, "public" needs no login
	access: A;
	schema: S;
	input: unknown;
	// The admin's reason, saved in history
	reason?: (data: z.output<S>) => string;
	// Slow calls to other services. Runs before the transaction, so no database connection waits on them
	before?: (data: z.output<S>) => Promise<void>;
	// One transaction: any error undoes everything. Do not call redirect() in here
	run: (context: {
		data: z.output<S>;
		account: A extends "public" ? null : CurrentAccount;
		tx: Tx;
	}) => Promise<T>;
};

const authorize = async (access: Access) => {
	if (access === "public") return null;
	const account = await currentAccount();
	if (!account) throw new AppError("signed_out", "Sign in to continue");
	if (access !== "any" && account.role !== access)
		throw new AppError("not_allowed", "You don't have access to do this");
	return account;
};

const validate = <S extends z.ZodType>(schema: S, input: unknown) => {
	const parsed = schema.safeParse(input);
	if (parsed.success) return parsed.data;

	const fields: Record<string, string> = {};
	for (const { path, message } of parsed.error.issues) fields[path.join(".")] ??= message;
	throw new AppError("invalid", "Check the marked fields", fields);
};

// Every server action goes through here: access, validation, transaction, logs, one result shape
export const action = async <S extends z.ZodType, A extends Access, T>({
	name,
	access,
	schema,
	input,
	reason,
	before,
	run,
}: ActionOptions<S, A, T>): Promise<ActionResult<T>> => {
	const start = performance.now();
	const log = logger.child({ action: name });
	let accountId: string | undefined;

	try {
		const account = await authorize(access);
		accountId = account?.id;
		const data = validate(schema, input);
		await before?.(data);

		const result = await db.transaction(async (tx) => {
			// The database rules and history read these
			await tx.execute(
				sql`SELECT set_config('app.user_id', ${accountId ?? ""}, true), set_config('app.reason', ${reason?.(data) ?? ""}, true)`,
			);
			return run({
				data,
				account: account as A extends "public" ? null : CurrentAccount,
				tx,
			});
		});

		log.info({ accountId, ms: Math.round(performance.now() - start) }, "Action done");
		return { ok: true, data: result };
	} catch (error) {
		const known = toAppError(error);
		if (!known) {
			log.error({ accountId, err: error }, "Action failed");
			return { ok: false, code: "unexpected", message: "Something went wrong. Try again." };
		}

		const { code, message, fields } = known;
		log.warn({ accountId, code, fields: fields && Object.keys(fields) }, message);
		return { ok: false, code, message, fields };
	}
};
