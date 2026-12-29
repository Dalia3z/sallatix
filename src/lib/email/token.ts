import { createHmac, timingSafeEqual } from "node:crypto";
import { resolveSessionSecret } from "@/lib/env";

/**
 * Stateless signed email-verification tokens (HMAC-SHA256, base64url),
 * mirroring the session-token format. No DB storage is required; the token
 * embeds the user id, purpose and expiry and is verified by signature.
 */

const PURPOSE = "email-verify";

function sign(data: string, secret: string): string {
  return createHmac("sha256", secret).update(data).digest("base64url");
}

function getSecret(): string {
  try {
    return resolveSessionSecret();
  } catch {
    return "";
  }
}

export interface EmailTokenPayload {
  sub: string;
  purpose: string;
  iat: number;
  exp: number;
}

export function createEmailVerificationToken(
  userId: string,
  ttlSeconds = 60 * 60 * 24,
): string | null {
  const secret = getSecret();
  if (!secret) return null;
  const iat = Math.floor(Date.now() / 1000);
  const payload: EmailTokenPayload = {
    sub: userId,
    purpose: PURPOSE,
    iat,
    exp: iat + ttlSeconds,
  };
  const header = Buffer.from(JSON.stringify(payload), "utf8").toString(
    "base64url",
  );
  return `${header}.${sign(header, secret)}`;
}

export function verifyEmailVerificationToken(
  token: string,
): EmailTokenPayload | null {
  const secret = getSecret();
  if (!secret) return null;
  const dot = token.indexOf(".");
  if (dot <= 0) return null;
  const header = token.slice(0, dot);
  const signature = token.slice(dot + 1);
  if (!header || !signature) return null;

  const expected = Buffer.from(sign(header, secret), "base64url");
  const provided = Buffer.from(signature, "base64url");
  if (provided.length !== expected.length) return null;
  if (!timingSafeEqual(provided, expected)) return null;

  try {
    const payload = JSON.parse(
      Buffer.from(header, "base64url").toString("utf8"),
    ) as Partial<EmailTokenPayload>;
    if (typeof payload.sub !== "string") return null;
    if (payload.purpose !== PURPOSE) return null;
    if (typeof payload.exp !== "number" || payload.exp * 1000 < Date.now()) {
      return null;
    }
    return payload as EmailTokenPayload;
  } catch {
    return null;
  }
}
