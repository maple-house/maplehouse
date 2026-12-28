import { Instrumentation } from "next";

export const onRequestError: Instrumentation.onRequestError = async (err, request, context) => {
	if (process.env.NEXT_RUNTIME !== "nodejs") return;
	const { logger } = await import("@/lib/logger");
	logger.error(
		{
			err,
			method: request.method,
			route: context.routePath,
			type: context.routeType,
		},
		"Uncaught server error",
	);
};
