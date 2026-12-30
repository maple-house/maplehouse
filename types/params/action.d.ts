declare global {
	type ActionFailure = {
		ok: false;
		code: string;
		message: string;
		fields?: Record<string, string>;
	};

	type ActionResult<T = void> = { ok: true; data: T } | ActionFailure;
}

export {};
