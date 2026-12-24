import { Resend } from "resend";

/**
 * Email delivery via Resend.
 *
 * A message that never reached Resend is a failure, not a success. When
 * RESEND_API_KEY / EMAIL_FROM are missing (local dev, or a deployment with no
 * mail provider yet) nothing leaves the server, so the caller is told exactly
 * that and can record it instead of believing the buyer was emailed.
 */

export const DEFAULT_EMAIL_FROM = "Sallatix <service@cinevoapp.com>";

export interface EmailMessage {
  to: string;
  subject: string;
  html: string;
  /**
   * Overrides the configured/default sender for this message only.
   */
  from?: string;
}

export interface EmailResult {
  ok: boolean;
  error?: string;
  id?: string;
}

export function isEmailConfigured(): boolean {
  return Boolean(
    process.env.RESEND_API_KEY &&
      (process.env.EMAIL_FROM ?? process.env.RESEND_FROM ?? DEFAULT_EMAIL_FROM),
  );
}

export async function sendEmail(message: EmailMessage): Promise<EmailResult> {
  const apiKey = process.env.RESEND_API_KEY;
  const from =
    message.from ??
    process.env.EMAIL_FROM ??
    process.env.RESEND_FROM ??
    DEFAULT_EMAIL_FROM;

  if (!apiKey) {
    console.log(
      `[email:not-sent] to=${message.to} subject=${message.subject} (RESEND_API_KEY is not set)\n${message.html}`,
    );
    return {
      ok: false,
      error: "RESEND_API_KEY is not set, so no email was sent.",
    };
  }
  if (!from) {
    console.log(
      `[email:not-sent] to=${message.to} subject=${message.subject} (EMAIL_FROM is not set)\n${message.html}`,
    );
    return {
      ok: false,
      error: "EMAIL_FROM is not set, so no email was sent.",
    };
  }

  try {
    const resend = new Resend(apiKey);
    const { data, error } = await resend.emails.send({
      from,
      to: [message.to],
      subject: message.subject,
      html: message.html,
    });
    if (error) return { ok: false, error: error.message };
    return { ok: true, id: data?.id };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Email failed.",
    };
  }
}
