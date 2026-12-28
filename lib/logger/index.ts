import pino from "pino";

const safeError = (error: unknown) => {
	if (!(error instanceof Error)) return { message: String(error) };

	const query = "query" in error ? error.query : undefined;
	const source: Error & { code?: string; constraint?: string; digest?: string } =
		query && error.cause instanceof Error ? error.cause : error;

	return {
		type: source.name,
		message: query && source === error ? "Query failed" : source.message,
		stack: query && source === error ? undefined : source.stack,
		code: source.code,
		constraint: source.constraint,
		digest: source.digest,
		query,
	};
};

const createLogger = () =>
	pino(
		{
			level:
				process.env.LOG_LEVEL ??
				(process.env.NODE_ENV === "development" ? "debug" : "info"),
			base: undefined,
			timestamp: pino.stdTimeFunctions.isoTime,
			formatters: { level: (label) => ({ level: label }) },
			serializers: { err: safeError },
			redact: ["password", "pin", "otp", "token", "*.password", "*.pin", "*.otp", "*.token"],
		},
		pino.multistream([
			{ level: "trace", stream: process.stdout },
			...(process.env.VERCEL ?
				[]
			:	[
					{
						level: "trace" as const,
						stream: pino.destination({ dest: "logs/app.log", mkdir: true }),
					},
					{
						level: "error" as const,
						stream: pino.destination({ dest: "logs/error.log", mkdir: true }),
					},
				]),
		]),
	);

const g = globalThis as unknown as { logger?: pino.Logger };
export const logger = g.logger ?? createLogger();
if (process.env.NODE_ENV !== "production") g.logger = logger;
