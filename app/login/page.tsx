import CodeForm from "@/components/login/CodeForm";
import LoginForm from "@/components/login/LoginForm";
import LoginShell from "@/components/login/LoginShell";
import { START_PAGE } from "@/constants/AUTH";
import { codeTriesLeft } from "@/lib/auth/codes";
import { currentAccount, pendingAccount } from "@/lib/auth/viewer";
import { Metadata } from "next";

export const metadata: Metadata = { title: "Log in · Maple House" };

const Step = async () => {
	const account = await currentAccount();
	if (account)
		return (
			<CodeForm email={account.email} triesLeft={0} startPage={START_PAGE[account.role]} />
		);

	const pending = await pendingAccount();
	if (!pending) return <LoginForm />;

	return <CodeForm email={pending.email} triesLeft={await codeTriesLeft(pending.id)} />;
};

const LoginPage = () => (
	<LoginShell>
		<Step />
	</LoginShell>
);

export default LoginPage;
