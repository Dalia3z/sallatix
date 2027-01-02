/**
 * Where a visit came from.
 *
 * The store records one thing about a visit: the first page view that brought
 * the browser here. Campaign tags, the referring page, the page it landed on and
 * when that happened are written to a first-party cookie by the middleware on
 * that very first request, and the checkout copies them onto every order the
 * visit produces. That is what makes a buyer's channel survive a guest checkout:
 * the order carries it, not a session, not an account and not the browser.
 *
 * Nothing here invents a value. A visit with no campaign tag and no outside
 * referrer is `direct`, which is what Google Analytics calls the same visit, and
 * a visit with no record at all stays null instead of being guessed into direct.
 *
 * Pure functions only: this module is imported by the middleware (edge runtime),
 * by server actions and by the unit tests, so it must not touch the database,
 * `next/headers` or any Node-only API.
 */

/** First-party cookie holding the first-touch record. */
export const ATTRIBUTION_COOKIE = "sallatix_attr";

/** 90 days: the window Google Analytics uses for an attribution report. */
export const ATTRIBUTION_MAX_AGE_SECONDS = 60 * 60 * 24 * 90;

export const DIRECT_SOURCE = "direct";
export const DIRECT_MEDIUM = "none";
export const REFERRAL_MEDIUM = "referral";

export interface Attribution {
  /** `utm_source`, else the referring host, else `direct`. */
  source: string;
  /** `utm_medium`, else `referral` for an outside referrer, else `none`. */
  medium: string | null;
  /** `utm_campaign`, when the link carried one. */
  campaign: string | null;
  /** The full referring URL, when it came from outside the store. */
  referrer: string | null;
  /** Path and query of the first page view. */
  landingPath: string;
  /** ISO timestamp of that first page view. */
  firstVisitAt: string;
}

const MAX_TOKEN = 120;
const MAX_URL = 512;
const MAX_PATH = 512;

function truncate(value: string, max: number): string {
  return value.length > max ? value.slice(0, max) : value;
}

/**
 * A campaign value, trimmed and stripped of control characters but otherwise
 * left as the advertiser wrote it: `Facebook` and `facebook` are two values in
 * Google Analytics too, and rewriting case here would make the order disagree
 * with the report it is meant to explain.
 */
export function cleanToken(value: string | null | undefined): string | null {
  if (!value) return null;
  const cleaned = value
    .replace(/[\u0000-\u001f\u007f]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  if (!cleaned) return null;
  return truncate(cleaned, MAX_TOKEN);
}

/** The referring URL, kept only when it is a real http(s) URL. */
export function cleanReferrer(value: string | null | undefined): string | null {
  if (!value) return null;
  let url: URL;
  try {
    url = new URL(value.trim());
  } catch {
    return null;
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return null;
  return truncate(url.toString(), MAX_URL);
}

/**
 * The host of a referring page, or null when the referrer is our own site (an
 * internal click is not a source) or is not a usable URL.
 */
export function externalReferrerHost(
  referrer: string | null | undefined,
  ownHost: string | null | undefined,
): string | null {
  if (!referrer) return null;
  let host: string;
  try {
    host = new URL(referrer).hostname.toLowerCase();
  } catch {
    return null;
  }
  if (!host) return null;
  const bare = host.replace(/^www\./, "");
  const own = ((ownHost ?? "").toLowerCase().split(":")[0] ?? "").replace(/^www\./, "");
  if (own && (bare === own || bare.endsWith(`.${own}`))) return null;
  return bare;
}

/**
 * Describe the visit that produced this page view.
 *
 * The order of precedence is the one advertisers expect: a campaign tag wins
 * over a referrer (a Google Ads click carries both, and the tag is the one that
 * says which campaign), a referrer from another site is a referral, and
 * everything else is direct.
 */
export function describeVisit(input: {
  pathname: string;
  search?: string;
  referrer?: string | null;
  host?: string | null;
  now?: Date;
}): Attribution {
  const pathname = input.pathname || "/";
  const search = input.search ?? "";
  const params = new URLSearchParams(search.startsWith("?") ? search.slice(1) : search);

  const utmSource = cleanToken(params.get("utm_source"));
  const utmMedium = cleanToken(params.get("utm_medium"));
  const utmCampaign = cleanToken(params.get("utm_campaign"));

  const referrer = cleanReferrer(input.referrer);
  const referrerHost = externalReferrerHost(referrer, input.host);

  return {
    source: utmSource ?? referrerHost ?? DIRECT_SOURCE,
    medium: utmMedium ?? (referrerHost ? REFERRAL_MEDIUM : DIRECT_MEDIUM),
    campaign: utmCampaign,
    referrer,
    landingPath: truncate(`${pathname}${search}`, MAX_PATH),
    firstVisitAt: (input.now ?? new Date()).toISOString(),
  };
}

/** The cookie value: URL-encoded JSON, safe for a cookie header. */
export function encodeAttribution(attribution: Attribution): string {
  return encodeURIComponent(JSON.stringify(attribution));
}

function asString(value: unknown, max: number): string | null {
  return typeof value === "string" && value.trim() ? truncate(value.trim(), max) : null;
}

/**
 * Read the cookie back. Anything malformed is treated as no record at all
 * rather than half a record: a source with no timestamp would be a claim we
 * cannot date.
 */
export function decodeAttribution(raw: string | null | undefined): Attribution | null {
  if (!raw) return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(decodeURIComponent(raw));
  } catch {
    return null;
  }
  if (!parsed || typeof parsed !== "object") return null;
  const record = parsed as Record<string, unknown>;
  const source = asString(record.source, MAX_TOKEN);
  const landingPath = asString(record.landingPath, MAX_PATH);
  const firstVisitAt = asString(record.firstVisitAt, 64);
  if (!source || !landingPath || !firstVisitAt) return null;
  if (Number.isNaN(new Date(firstVisitAt).getTime())) return null;
  return {
    source,
    medium: asString(record.medium, MAX_TOKEN),
    campaign: asString(record.campaign, MAX_TOKEN),
    referrer: asString(record.referrer, MAX_URL),
    landingPath,
    firstVisitAt,
  };
}

/**
 * The Google Analytics client id, taken from the `_ga` cookie so an order can be
 * tied to the visit Analytics saw. `_ga` looks like `GA1.1.123456789.1699999999`
 * and the client id is everything after the version prefix.
 */
export function readGaClientId(cookieValue: string | null | undefined): string | null {
  if (!cookieValue) return null;
  const parts = cookieValue.split(".");
  if (parts.length < 4 || parts[0] !== "GA1") return null;
  const clientId = parts.slice(2).join(".");
  return /^[0-9][0-9.]*$/.test(clientId) ? truncate(clientId, 64) : null;
}
