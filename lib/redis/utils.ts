import { AppError } from "@/utils/error/AppError";

export function assertExec(res: [Error | null, unknown][] | null) {
  if (!res || res.some(([e]) => e)) throw new AppError("Unable to process request", true);
}