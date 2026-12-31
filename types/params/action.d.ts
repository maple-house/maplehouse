import type { z } from "zod";

declare global {
	// What action() gives to run. Account is null for "public" actions
	type ActionContext<S extends z.ZodType, Account = null> = {
		data: z.output<S>;
		account: Account;
		tx: Tx;
	};

	type ActionFailure = {
		ok: false;
		code: string;
		message: string;
		fields?: Record<string, string>;
	};

	type ActionResult<T = void> = { ok: true; data: T } | ActionFailure;
}

export {};
