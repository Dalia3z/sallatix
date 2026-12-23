/**
 * The site's absolute base URL, for links that must work outside the browser
 * that placed the order (the order confirmation email).
 *
 * APP_URL wins when it is set. Without it, Vercel's own production hostname is
 * used, so a deployment that never had APP_URL configured still sends a link
 * that points at the real store instead of http://localhost:3000.
 */
function isLocalHost(value: string): boolean {
  return /^https?:\/\/(localhost|127\.0\.0\.1)([:/]|$)/i.test(value);
}

export function appBaseUrl(): string {
  const explicit = (
    process.env.APP_URL ??
    process.env.NEXT_PUBLIC_APP_URL ??
    ""
  ).trim();
  // A localhost URL is never right in production: it would put a dead link in a
  // buyer's email. Ignore it there and use the deployed hostname instead.
  const explicitIsUsable =
    explicit.length > 0 &&
    !(process.env.NODE_ENV === "production" && isLocalHost(explicit));
  if (explicitIsUsable) return explicit.replace(/\/+$/, "");

  const vercel = (
    process.env.VERCEL_PROJECT_PRODUCTION_URL ??
    process.env.VERCEL_URL ??
    ""
  ).trim();
  if (vercel) {
    return `https://${vercel.replace(/^https?:\/\//, "").replace(/\/+$/, "")}`;
  }

  return "http://localhost:3000";
}

/** Absolute URL for a path, e.g. an order link. */
export function absoluteUrl(path: string): string {
  return `${appBaseUrl()}${path}`;
}
