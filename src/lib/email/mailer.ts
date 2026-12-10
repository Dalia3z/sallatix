import { Resend } from "resend";

/**
 * Email delivery via Resend. When RESEND_API_KEY / EMAIL_FROM are not
 * configured (local dev), the message is logged to the server console instead
 * of being sent, so the full flow stays testable without credentials.
 */

export interface EmailMessage {
  to: string;
  subject: string;
  html: string;
}

export function isEmailConfigured(): boolean {
  return Boolean(
    process.env.RESEND_API_KEY &&
      (process.env.EMAIL_FROM ?? process.env.RESEND_FROM),
  );
}

export async function sendEmail(
  message: EmailMessage,
): Promise<{ ok: boolean; error?: string }> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM ?? process.env.RESEND_FROM;

  if (!apiKey || !from) {
    console.log(
      `[email:dev] to=${message.to} subject=${message.subject}\n${message.html}`,
    );
    return { ok: true };
  }

  try {
    const resend = new Resend(apiKey);
    const { error } = await resend.emails.send({
      from,
      to: [message.to],
      subject: message.subject,
      html: message.html,
    });
    if (error) return { ok: false, error: error.message };
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Email failed.",
    };
  }
}
