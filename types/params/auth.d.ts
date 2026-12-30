import { currentVisitor } from "@/lib/auth/guards/visitor";
import { currentAccount } from "@/lib/auth/viewer";

declare global {
	// "code": password accepted, email code still missing
	type SessionStep = "code" | "done";

	type CurrentAccount = NonNullable<Awaited<ReturnType<typeof currentAccount>>>;

	type Visitor = Awaited<ReturnType<typeof currentVisitor>>;

	type PasswordRule = { label: string; pattern: string };
}

export {};
