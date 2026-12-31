/**
 * HeroDrop (herodrop.ma) custom-API client.
 *
 * HeroDrop is the store's second supplier: it holds the stock and delivers cash
 * on delivery, the way COD Solutions does for the rest of the catalogue. Its
 * API is inbound only - one webhook per linked store, and the token inside that
 * URL is the whole credential - so the token lives in the environment as
 * HERODROP_WEBHOOK_TOKEN and is never returned, logged or echoed in an error.
 *
 * There is no status endpoint. An order's state lives in their dashboard and in
 * their Telegram alerts, so nothing here polls: see push-order.ts.
 *
 * Server only: this module reads the token from process.env and is imported by
 * server actions only.
 */

const DEFAULT_BASE = "https://herodrop.ma";
const TIMEOUT_MS = 10_000;

export type HerodropErrorCode =
  | "missing_token"
  | "unauthorized"
  | "bad_request"
  | "rate_limited"
  | "server"
  | "network";

export class HerodropApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: HerodropErrorCode,
    message: string,
    readonly retryAfterSeconds?: number,
  ) {
    super(message);
    this.name = "HerodropApiError";
  }
}

export type HerodropOrderPayload = {
  customer_name: string;
  customer_phone: string;
  /** A city name from their own list; see canonicalCity below. */
  city: string;
  customer_address?: string;
  /** What the buyer pays, in dirhams. */
  total_amount?: number;
  notes?: string;
  /** Our order reference: their dedupe key, so a retry cannot duplicate. */
  external_order_id?: string;
  items?: Array<{
    sku: string;
    product_name?: string;
    variation?: string;
    quantity: number;
    price?: number;
  }>;
};

export type HerodropAnswer =
  | { kind: "created"; orderNumber: string | null }
  | { kind: "duplicate"; orderNumber: string | null }
  | { kind: "error"; code: HerodropErrorCode; message: string; retryAfterSeconds?: number };

function baseUrl(): string {
  return (process.env.HERODROP_API_BASE ?? DEFAULT_BASE).replace(/\/+$/, "");
}

function webhookToken(): string {
  const token = (process.env.HERODROP_WEBHOOK_TOKEN ?? "").trim();
  if (!token) {
    throw new HerodropApiError(
      0,
      "missing_token",
      "HeroDrop is not configured on this environment (HERODROP_WEBHOOK_TOKEN is missing).",
    );
  }
  return token;
}

function firstString(value: unknown): string | null {
  if (typeof value === "string" && value.trim()) return value.trim();
  if (typeof value === "number") return String(value);
  return null;
}

/**
 * Their order number, wherever the answer put it. A 201 carries it at the top
 * level; a 200 (duplicate) may carry the existing order instead.
 */
export function readHerodropOrderNumber(body: unknown): string | null {
  if (!body || typeof body !== "object") return null;
  const root = body as Record<string, unknown>;
  const candidates: unknown[] = [
    root.order_number,
    root.orderNumber,
    root.order_id,
    root.number,
    root.reference,
  ];
  const nested = root.data ?? root.order;
  if (nested && typeof nested === "object") {
    const inner = nested as Record<string, unknown>;
    candidates.push(inner.order_number, inner.orderNumber, inner.order_id, inner.number, inner.reference);
  }
  for (const candidate of candidates) {
    const value = firstString(candidate);
    if (value) return value;
  }
  return null;
}

/** A readable reason out of a 422, without ever inventing one. */
export function readHerodropMessage(body: unknown): string | null {
  if (!body || typeof body !== "object") return null;
  const root = body as Record<string, unknown>;
  const direct = firstString(root.message) ?? firstString(root.error) ?? firstString(root.detail);
  if (direct) return direct;
  const errors = root.errors;
  if (errors && typeof errors === "object") {
    for (const value of Object.values(errors as Record<string, unknown>)) {
      if (Array.isArray(value)) {
        const first = value.map(firstString).find(Boolean);
        if (first) return first;
      }
      const single = firstString(value);
      if (single) return single;
    }
  }
  return null;
}

/**
 * What their answer means, as a value. Kept pure so it can be tested without a
 * network: 201 created, 200 already there (their dedupe), 401 bad token, 422
 * missing or invalid data, 429 too fast.
 */
export function readHerodropAnswer(
  status: number,
  body: unknown,
  retryAfterSeconds?: number,
): HerodropAnswer {
  if (status === 201) return { kind: "created", orderNumber: readHerodropOrderNumber(body) };
  if (status === 200) return { kind: "duplicate", orderNumber: readHerodropOrderNumber(body) };
  if (status === 401 || status === 403) {
    return {
      kind: "error",
      code: "unauthorized",
      message: "HeroDrop rejected the store token. Create a new link in HeroDrop and update HERODROP_WEBHOOK_TOKEN.",
    };
  }
  if (status === 422 || status === 400) {
    return {
      kind: "error",
      code: "bad_request",
      message:
        readHerodropMessage(body) ??
        "HeroDrop refused the order as incomplete (it needs a name, a phone and a city).",
    };
  }
  if (status === 429) {
    return {
      kind: "error",
      code: "rate_limited",
      message: "HeroDrop is rate limiting us (120 orders a minute). The order was not sent.",
      retryAfterSeconds,
    };
  }
  if (status >= 500) {
    return { kind: "error", code: "server", message: "HeroDrop had a server error." };
  }
  return { kind: "error", code: "bad_request", message: `HeroDrop answered ${status}.` };
}

/**
 * Create the order at HeroDrop. Not retried here: the caller owns the retry, and
 * a retry is safe because external_order_id makes a second copy impossible.
 */
export async function createOrder(payload: HerodropOrderPayload): Promise<HerodropAnswer> {
  const url = `${baseUrl()}/api/webhooks/custom/${encodeURIComponent(webhookToken())}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  let response: Response;
  try {
    response = await fetch(url, {
      method: "POST",
      signal: controller.signal,
      cache: "no-store",
      headers: { Accept: "application/json", "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  } catch {
    throw new HerodropApiError(0, "network", "HeroDrop did not answer in time.");
  } finally {
    clearTimeout(timer);
  }

  let body: unknown = null;
  try {
    body = await response.json();
  } catch {
    body = null;
  }

  const retryAfter = Number(response.headers.get("retry-after") ?? "");
  return readHerodropAnswer(
    response.status,
    body,
    Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter : undefined,
  );
}

export type HerodropCity = { id: number; name: string; shippingFee: number };

let cityCache: { at: number; cities: HerodropCity[] } | null = null;
const CITY_TTL_MS = 60 * 60 * 1000;

/**
 * Their city table with the shipping fee each one costs. Public, no token.
 * Cached per server instance for an hour: it changes when they add a town, not
 * between two orders.
 */
export async function listCities(): Promise<HerodropCity[]> {
  if (cityCache && Date.now() - cityCache.at < CITY_TTL_MS) return cityCache.cities;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  let response: Response;
  try {
    response = await fetch(`${baseUrl()}/api/cities`, {
      signal: controller.signal,
      cache: "no-store",
      headers: { Accept: "application/json" },
    });
  } catch {
    throw new HerodropApiError(0, "network", "Could not read the HeroDrop city list.");
  } finally {
    clearTimeout(timer);
  }
  if (!response.ok) {
    throw new HerodropApiError(response.status, "server", "Could not read the HeroDrop city list.");
  }
  const body = (await response.json()) as {
    cities?: Array<{ id?: number; name?: string; shipping_fee?: number }>;
  };
  const cities: HerodropCity[] = (body.cities ?? [])
    .map((city) => ({
      id: Number(city.id ?? 0),
      name: String(city.name ?? "").trim(),
      shippingFee: Number(city.shipping_fee ?? 0),
    }))
    .filter((city) => city.name.length > 0);
  cityCache = { at: Date.now(), cities };
  return cities;
}

/** Accents, case and double spaces are how a city name differs between forms. */
export function normalizeCityName(raw: string): string {
  return raw
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/**
 * The same town written two ways. Buyers type "Sidi Yahia du Gharb"; HeroDrop's
 * table says "Sidi Yahya El Gharb". The pair is the whole difference, and an
 * unmatched city is not harmless: their API falls back to its default city
 * (Rabat), which changes the delivery fee and the courier's destination.
 */
const CITY_WORD_ALIASES: Record<string, string> = {
  yahia: "yahya",
  casa: "casablanca",
};

/** Joining words that carry no town: "du", "el", "de", "al"... */
const CITY_CONNECTORS = new Set(["du", "de", "des", "el", "la", "le", "les", "al", "a", "d", "l"]);

function cityWords(raw: string): string[] {
  return normalizeCityName(raw)
    .split(" ")
    .filter((word) => word.length > 0 && !CITY_CONNECTORS.has(word))
    .map((word) => CITY_WORD_ALIASES[word] ?? word)
    .sort();
}

/** Same set of words, order and connectors aside. "sidi yahia du gharb" = "Sidi Yahya El Gharb". */
function sameCityWords(a: string, b: string): boolean {
  const left = cityWords(a);
  const right = cityWords(b);
  return left.length > 0 && left.length === right.length && left.every((word, index) => word === right[index]);
}

/**
 * The city as HeroDrop spells it. Their list is the authority on which towns
 * they deliver to; when the buyer's text is not in it, their own text is sent
 * unchanged rather than a guess - the order is then still visible to the seller
 * with a city they can correct in the dashboard.
 *
 * Matching is exact first, then word-for-word with connectors and the known
 * spelling pairs ignored. That second pass is deliberately narrow: every word
 * has to line up, so "sidi yahya zaer" can never be taken for "Sidi Yahya El
 * Gharb", and two towns that answer to the same words are left unmatched
 * rather than guessed between.
 */
export async function canonicalCity(raw: string): Promise<{ matched: boolean; sent: string }> {
  const wanted = normalizeCityName(raw);
  if (!wanted) return { matched: false, sent: raw.trim() };
  try {
    const cities = await listCities();
    const exact = cities.find((city) => normalizeCityName(city.name) === wanted);
    if (exact) return { matched: true, sent: exact.name };
    const candidates = cities.filter((city) => sameCityWords(city.name, raw));
    if (candidates.length === 1) return { matched: true, sent: candidates[0]!.name };
  } catch {
    // Their city list being down must not stop a confirmed order from leaving.
  }
  return { matched: false, sent: raw.trim() };
}
