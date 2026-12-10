import { createEmailVerificationToken } from "./token";
import { sendEmail } from "./mailer";

export function verificationUrl(token: string): string {
  const base =
    process.env.APP_URL ??
    process.env.NEXT_PUBLIC_APP_URL ??
    "http://localhost:3000";
  return `${base.replace(/\/+$/, "")}/verify-email?token=${encodeURIComponent(token)}`;
}

export async function sendVerificationEmail(
  userId: string,
  email: string,
): Promise<void> {
  const token = createEmailVerificationToken(userId);
  if (!token) return;
  const url = verificationUrl(token);
  await sendEmail({
    to: email,
    subject: "Verify your Sallatix account",
    html: `
      <div style="font-family:system-ui,sans-serif;max-width:480px;margin:auto;padding:24px">
        <h2 style="color:#0e4238">Welcome to Sallatix</h2>
        <p>Please verify your email address to activate your account.</p>
        <p style="margin:24px 0">
          <a href="${url}" style="background:#187e66;color:#fff;padding:12px 20px;border-radius:8px;text-decoration:none">Verify my email</a>
        </p>
        <p style="color:#666;font-size:12px">This link expires in 24 hours. If you didn't create an account, you can ignore this email.</p>
      </div>
    `,
  });
}
