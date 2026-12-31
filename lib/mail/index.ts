import { after } from "next/server";
import { createTransport } from "nodemailer";
import { logger } from "../logger";
import { CODE, SUPPORT_EMAIL, INVITE_SECONDS } from "@/constants/AUTH";
import { formatDateTime } from "../helpers/date";
import { Account } from "@/database";

const { SMTP_HOST, SMTP_USER, SMTP_PASS, NODE_ENV } = process.env;
if (!SMTP_HOST && NODE_ENV === "production") throw new Error("SMTP_HOST is not defined!");

const transport =
	SMTP_HOST ?
		createTransport({
			host: SMTP_HOST,
			port: 587,
			requireTLS: true,
			auth: { user: SMTP_USER, pass: SMTP_PASS },
		})
	:	null;

type Mail = { to: string; subject: string; lines: string[]; code?: string; link?: string };

const safe = (text: string) =>
	text.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

// Mail apps do not read global.css so its light colors are repeated here
const html = ({ subject, lines, code, link }: Mail) => `<!doctype html>
<html lang="en">
<head><meta name="viewport" content="width=device-width, initial-scale=1"></head>
<body style="margin:0;padding:32px 16px;background:#f5f8f8;font-family:Figtree,Arial,sans-serif;color:#0f1b24">
<table role="presentation" align="center" width="100%" style="max-width:480px;background:#ffffff;border-radius:18px">
<tr><td style="padding:32px">
<p style="margin:0 0 24px;font-size:18px;font-weight:700;color:#343330">Maple House</p>
<h1 style="margin:0 0 12px;font-size:22px">${safe(subject)}</h1>
${code ? `<p style="margin:20px 0;padding:16px;border-radius:14px;background:#eff3f4;text-align:center;font-size:32px;font-weight:700;letter-spacing:8px">${code}</p>` : ""}
${lines.map((line) => `<p style="margin:0 0 12px;font-size:15px;line-height:1.5;color:#44505b">${safe(line)}</p>`).join("\n")}
${link ? `<p style="margin:24px 0 0"><a href="${safe(link)}" style="display:inline-block;padding:12px 20px;border-radius:12px;background:#9c5536;color:#ffffff;font-size:15px;font-weight:600;text-decoration:none">${safe(subject)}</a></p>` : ""}
</td></tr>
</table>
</body>
</html>`;

const deliver = async (mail: Mail) => {
	const { to, subject, lines, code, link } = mail;
	const text = [code, ...lines, link].filter(Boolean).join("\n\n");
	if (!transport) return logger.info({ to, text }, `Mail not sent: ${subject}`);

	await transport.sendMail({
		from: `Maple House <${SUPPORT_EMAIL}>`,
		to,
		subject,
		text,
		html: html(mail),
	});
};

// Sent after the reply, so a slow mail server never holds up the login
const send = (mail: Mail) =>
	after(() =>
		deliver(mail).catch((err) => logger.error({ err }, `Mail failed: ${mail.subject}`)),
	);

export const sendLogicCode = (to: string, code: string) =>
	send({
		to,
		code,
		subject: "Your login code",
		lines: [
			`This code works for ${CODE.SECONDS / 60} minutes.`,
			"Never share it. Maple House will not ask for it by phone, chat or email.",
		],
	});

export const sendLoginWarning = (to: string, { ip, place, device }: Visitor) =>
	send({
		to,
		subject: "Too many failed logins",
		lines: [
			"Someone tried to log in to your account too many times, so we blocked those attempts for 24 hours.",
			`Time: ${formatDateTime(new Date())}`,
			`Place: ${place}`,
			`Device: ${device}`,
			`IP address: ${ip}`,
			`If this was not you, write to us at ${SUPPORT_EMAIL}`,
		],
	});

type Invited = { email: string; firstName: string };

const inviteMail = ({ email, firstName }: Invited, link: string): Mail => ({
	to: email,
	link,
	subject: "Set your password",
	lines: [
		`Hi ${firstName}, your Maple House account is ready. Set a password to use it.`,
		`This link works once, for ${INVITE_SECONDS / 60} minutes.`,
		`If it has stopped working, write to us at ${SUPPORT_EMAIL} for a new one.`,
	],
});

export const sendInvite = (to: Invited, link: string) => send(inviteMail(to, link));

// For scripts: there is no reply to wait for, and a failed mail must be seen
export const sendInviteNow = (to: Invited, link: string) => deliver(inviteMail(to, link));

export const sendPasswordSet = (
	admins: string[],
	{
		firstName,
		lastName,
		email,
		role,
	}: Pick<Account, "firstName" | "lastName" | "email" | "role">,
	missing: string[],
) =>
	send({
		to: admins.join(", "),
		subject: `${firstName} ${lastName} ${missing.length ? "is waiting to be turned on" : "is now active"}`,
		lines: [
			`${firstName} ${lastName} (${role}, ${email}) has set a password.`,
			missing.length ?
				`The account is not active yet. It still needs ${missing.join(" and ")}.`
			:	"The account is active and can log in.",
		],
	});
