import "server-only";
import nodemailer, { type Transporter } from "nodemailer";

/**
 * Plain-text email from a PFAG mailbox over SMTP (any provider: the Namecheap mailbox,
 * Google Workspace, Zoho, Brevo...). Used for staff replies and player password resets.
 *
 * SMTP_HOST, SMTP_PORT (465 or 587), SMTP_USER, SMTP_PASS, MAIL_FROM, MAIL_FROM_NAME, MAIL_REPLY_TO
 */
export const mailEnabled = Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS && process.env.MAIL_FROM);

let transport: Transporter | null = null;

export async function sendMail(to: string, subject: string, text: string): Promise<boolean> {
  if (!mailEnabled || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) return false;
  const port = Number(process.env.SMTP_PORT || 465);
  transport ??= nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure: port === 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  });
  const clean = (s: string) => s.replace(/[\r\n]+/g, " ").trim();
  try {
    await transport.sendMail({
      from: { name: clean(process.env.MAIL_FROM_NAME || "PFAG"), address: process.env.MAIL_FROM! },
      replyTo: process.env.MAIL_REPLY_TO || process.env.MAIL_FROM,
      to,
      subject: clean(subject),
      text,
    });
    return true;
  } catch (err) {
    console.error("Email failed", err);
    return false;
  }
}
