import LoginCard from "@/components/login/helpers/LoginCard";
import LoginShell from "@/components/login/LoginShell";
import SetPasswordForm from "@/components/login/SetPasswordForm";
import { INVITE_SECONDS, SUPPORT_EMAIL } from "@/constants/AUTH";
import { findInvited } from "@/lib/auth/invites";
import { Metadata } from "next";

// no-referrer: the address holds the token, so no other site may see it
export const metadata: Metadata = {
	title: "Set your password · Maple House",
	referrer: "no-referrer",
};

type Props = PageProps<"/set-password">;

// Only looks the link up. Mail scanners open links too and that must not use it up
const Step = async ({ searchParams }: Props) => {
	const { token } = await searchParams;
	const account = typeof token === "string" ? await findInvited(token) : null;

	return account ?
			<SetPasswordForm email={account.email} token={token as string} />
		:	<LoginCard
				title="This link no longer works"
				description={`A link works once, for ${INVITE_SECONDS / 60} minutes, and a newer link replaces it. Use the newest email, or write to ${SUPPORT_EMAIL}.`}
			/>;
};

const SetPasswordPage = (props: Props) => (
	<LoginShell>
		<Step {...props} />
	</LoginShell>
);

export default SetPasswordPage;
