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

type Mail = {
	to: string;
	subject: string;
	lines: string[];
	code?: string;
	link?: string;
	facts?: Record<string, string>;
};

const safe = (text: string) =>
	text.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

const support = `<a href="mailto:${SUPPORT_EMAIL}" class="link" style="color:#743a22">${SUPPORT_EMAIL}</a>`;

const paragraph = (line: string) =>
	`<p class="text" style="margin:0 0 16px;font-size:16px;line-height:1.625;color:#44505b">${safe(line).replace(SUPPORT_EMAIL, support)}</p>`;

const codeBox = (code: string) =>
	`<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:28px 0"><tr><td class="box code" align="center" style="padding:24px 12px 24px 20px;border-radius:10px;background-color:#f8ede6;font-size:34px;line-height:1.2;font-weight:bold;letter-spacing:8px;color:#743a22">${code}</td></tr></table>`;

const factList = (facts: Record<string, string>) =>
	`<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:24px 0"><tr><td class="box" style="padding:16px 20px;border-radius:10px;background-color:#f8ede6">
${Object.entries(facts)
	.map(
		([name, value]) =>
			`<p class="text" style="margin:0;font-size:15px;line-height:1.8;color:#44505b"><strong class="title" style="color:#343330">${name}:</strong> ${safe(value)}</p>`,
	)
	.join("\n")}
</td></tr></table>`;

// The button is drawn with borders because Outlook ignores padding on links
const linkButton = (link: string, label: string) =>
	`<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:30px 0"><tr><td align="center"><a href="${safe(link)}" class="button" style="display:inline-block;box-sizing:border-box;border:solid #9c5536;border-width:12px 24px;border-radius:10px;background-color:#9c5536;font-size:16px;font-weight:bold;color:#ffffff;text-decoration:none">${safe(label)}</a></td></tr></table>`;

const linkBackup = (link: string) =>
	`<div class="line" style="margin:24px 0 0;padding:24px 0 0;border-top:1px solid #e6ecee">
<p class="text" style="margin:0 0 8px;font-size:13px;line-height:1.625;color:#626c77">If the button does not work, copy this link into your browser:</p>
<p style="margin:0;font-size:13px;line-height:1.625;word-break:break-all"><a href="${safe(link)}" class="link" style="color:#743a22">${safe(link)}</a></p>
</div>`;

// Based on Postmark's "basic" email template, MIT licence, Copyright (c) 2015 Wildbit
// https://github.com/ActiveCampaign/postmark-templates
// Mail apps do not read globals.css, so its light and dark colours are repeated here
const html = ({ subject, lines: [lead, ...rest], code, link, facts }: Mail) => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light dark">
<meta name="supported-color-schemes" content="light dark">
<title>${safe(subject)}</title>
<style>
@media only screen and (max-width: 600px) {
	.cell { padding: 32px 24px !important; }
	.button { width: 100% !important; text-align: center !important; }
}
@media (prefers-color-scheme: dark) {
	.page { background-color: #0c1013 !important; }
	.card { background-color: #141a1f !important; }
	.box { background-color: #33241e !important; }
	.line { border-color: #2e3840 !important; }
	.title { color: #f2f6f7 !important; }
	.text { color: #bac4ca !important; }
	.code, .link { color: #f2c6ae !important; }
}
</style>
</head>
<body class="page" style="margin:0;padding:0;background-color:#f5f8f8;-webkit-text-size-adjust:none">
<div style="display:none;max-height:0;overflow:hidden;mso-hide:all">${safe(lead)}</div>
<table role="presentation" class="page" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f5f8f8;font-family:Figtree,Helvetica,Arial,sans-serif">
<tr><td align="center" style="padding:40px 12px">
<table role="presentation" width="570" cellpadding="0" cellspacing="0" style="width:100%;max-width:570px">
<tr><td class="card cell" align="left" style="padding:45px;border-top:4px solid #9c5536;background-color:#ffffff">
<h1 class="title" style="margin:0 0 12px;font-size:22px;line-height:1.3;font-weight:bold;color:#343330">${safe(subject)}</h1>
${paragraph(lead)}
${code ? codeBox(code) : ""}
${facts ? factList(facts) : ""}
${link ? linkButton(link, subject) : ""}
${rest.map(paragraph).join("\n")}
${link ? linkBackup(link) : ""}
</td></tr>
<tr><td class="text" align="center" style="padding:28px 24px 0;font-size:13px;line-height:1.625;color:#626c77">Questions? Write to ${support}</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;

const deliver = async (mail: Mail) => {
	const { to, subject, lines, code, link, facts = {} } = mail;
	const details = Object.entries(facts).map(([name, value]) => `${name}: ${value}`);
	const text = [code, ...lines, ...details, link].filter(Boolean).join("\n\n");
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
			`If this was not you, write to us at ${SUPPORT_EMAIL}`,
		],
		facts: {
			Time: formatDateTime(new Date()),
			Place: place,
			Device: device,
			"IP address": ip,
		},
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
