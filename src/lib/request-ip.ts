import { headers } from "next/headers";

/**
 * The client's address, for rate limiting only.
 *
 * Vercel sets `x-real-ip` to the address it saw and appends to
 * `x-forwarded-for`. The leftmost entry of `x-forwarded-for` is whatever the
 * client chose to send, so it is not trusted here: an attacker could put a
 * fresh address in it on every attempt and never meet a per-address limit. The
 * last entry is the one the platform added.
 */
export async function requestIp(): Promise<string> {
  try {
    const h = await headers();
    const real = h.get("x-real-ip")?.trim();
    if (real) return real;
    const forwarded = h.get("x-forwarded-for");
    if (forwarded) {
      const parts = forwarded
        .split(",")
        .map((part) => part.trim())
        .filter(Boolean);
      const last = parts[parts.length - 1];
      if (last) return last;
    }
  } catch {
    // Not in a request (a script, a build): fall through to the shared bucket.
  }
  return "unknown";
}
