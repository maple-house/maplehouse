import CodeForm from "@/components/login/CodeForm";
import LoginForm from "@/components/login/LoginForm";
import LoginShell from "@/components/login/LoginShell";
import { START_PAGE } from "@/constants/AUTH";
import { currentAccount, pendingAccount } from "@/lib/auth/viewer";
import { Metadata } from "next";
import { redirect } from "next/navigation";

export const metadata: Metadata = { title: "Log in · Maple House" };

const Step = async () => {
	const account = await currentAccount();
	if (account) redirect(START_PAGE[account.role]);

	const pending = await pendingAccount();
	return pending ? <CodeForm email={pending.email} /> : <LoginForm />;
};

const LoginPage = () => (
	<LoginShell>
		<Step />
	</LoginShell>
);

export default LoginPage;
