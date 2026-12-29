import { Resend } from "resend";
import { isVercelPreview } from "@/lib/env";

/**
 * Email delivery via Resend.
 *
 * A message that never reached Resend is a failure, not a success. When
 * RESEND_API_KEY is missing (local dev, or a deployment with no mail provider
 * yet) nothing leaves the server, so the caller is told exactly that and can
 * record it instead of believing the buyer was emailed.
 *
 * The sender is decided here, deliberately: SALLATIX_EMAIL_FROM, else the
 * verified-domain default. The generic EMAIL_FROM / RESEND_FROM variables are
 * NOT read, because a stale value left in a deployment environment silently
 * overrode the sender with an unverified domain and every buyer email was
 * refused while the code looked correct.
 */

export const DEFAULT_EMAIL_FROM = "Sallatix <service@cinevoapp.com>";

/**
 * The sender for buyer and account mail. Only SALLATIX_EMAIL_FROM overrides it.
 * A preview uses its own sender when it has one, so a test message can never be
 * attributed to the live store's domain by accident.
 */
export function configuredEmailFrom(): string {
  if (isVercelPreview()) {
    const preview = (process.env.PREVIEW_EMAIL_FROM ?? "").trim();
    if (preview) return preview;
  }
  return (process.env.SALLATIX_EMAIL_FROM ?? "").trim() || DEFAULT_EMAIL_FROM;
}

/**
 * The key this deployment may send with.
 *
 * A preview reads PREVIEW_RESEND_API_KEY and nothing else: the production key
 * is not in a preview's environment at all, and even if it were left there by
 * hand it would be ignored here rather than mail a real customer from a test
 * deployment. A preview with no key of its own sends nothing and says so.
 */
function emailApiKey(): string | null {
  if (isVercelPreview()) {
    return (process.env.PREVIEW_RESEND_API_KEY ?? "").trim() || null;
  }
  return (process.env.RESEND_API_KEY ?? "").trim() || null;
}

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
  return Boolean(emailApiKey());
}

export async function sendEmail(message: EmailMessage): Promise<EmailResult> {
  const apiKey = emailApiKey();
  const from = message.from ?? configuredEmailFrom();

  if (!apiKey) {
    if (isVercelPreview()) {
      // Loud on purpose: a preview that quietly drops mail is a preview that
      // passes a test it should have failed.
      console.error(
        `[email:blocked-in-preview] to=${message.to} subject=${message.subject} - this preview deployment has no PREVIEW_RESEND_API_KEY, so nothing was sent.`,
      );
      return {
        ok: false,
        error:
          "Email is disabled in this preview deployment: it has no PREVIEW_RESEND_API_KEY of its own, and the production key is never used here.",
      };
    }
    console.log(
      `[email:not-sent] to=${message.to} subject=${message.subject} (RESEND_API_KEY is not set)\n${message.html}`,
    );
    return {
      ok: false,
      error: "RESEND_API_KEY is not set, so no email was sent.",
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
