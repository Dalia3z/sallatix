/**
 * COD Solutions seller API client.
 *
 * Server only. The key never reaches the browser: this module is imported by
 * route handlers and server actions, and the base URL is the API host, which
 * sends no CORS headers for browser calls anyway.
 *
 * The API is not idempotent (no idempotency key on POST /orders), so nothing
 * here retries a POST on its own. Retry safety lives in push-order.ts, which
 * reads the order back before trying again.
 */

const DEFAULT_BASE = "https://apis.codsolutions.ma/api/v1/seller-api";
const TIMEOUT_MS = 10_000;

export type CodErrorCode =
  | "missing_key"
  | "unauthorized"
  | "not_found"
  | "bad_request"
  | "rate_limited"
  | "server"
  | "network";

export class CodApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: CodErrorCode,
    message: string,
    readonly retryAfterSeconds?: number,
    /** COD's own sentence from the response body, when it sent a readable one. */
    readonly codMessage?: string,
  ) {
    super(message);
    this.name = "CodApiError";
  }
}

/**
 * True when COD refused an order because a product on it is not an accepted
 * offer on the seller account. That refusal is a wait, not a failure: the order
 * goes through as soon as the product is accepted in their dashboard.
 */
export function isProductsNotAccepted(error: unknown): boolean {
  if (!(error instanceof CodApiError) || error.status !== 422) return false;
  const text = `${error.codMessage ?? ""} ${error.message}`.toLowerCase();
  return text.includes("not accepted offers") || text.includes("do not belong to the authenticated seller");
}

/**
 * COD's own validation sentence from a 422 body.
 *
 * Only their `message` field is read, never the rest: their debug mode is on in
 * production and the body of a server error carries stack traces and server
 * paths. A 422 is different - the message there is the reason the order was
 * refused, and dropping it is what made "refused the request as invalid" hide a
 * week of refused orders.
 */
async function validationMessage(response: Response): Promise<string | null> {
  try {
    const text = await response.text();
    if (!text) return null;
    const body = JSON.parse(text) as { message?: unknown };
    const message = typeof body.message === "string" ? body.message.trim() : "";
    if (!message) return null;
    return message.length > 300 ? `${message.slice(0, 300)}...` : message;
  } catch {
    return null;
  }
}

export type CodProduct = {
  id: string;
  sku: string;
  name: string;
  available_quantity?: { key?: string; label?: string };
};

export type CodState = { name?: string; key?: string; label?: string } | string | null;

export type CodOrderHistoryEntry = {
  /** A number in their docs, a string in some responses. */
  id: number | string;
  comment?: string | null;
  state?: CodState;
  state_name?: string | null;
};

export type CodOrder = {
  id: number | string;
  ref?: string;
  recipient_name?: string;
  recipient_phone?: string;
  city_name?: string;
  amount?: number | string;
  items?: unknown[];
  history?: CodOrderHistoryEntry[];
  /** Some responses carry the state at the top level instead of in history. */
  state?: CodState;
  status?: CodState;
};

type Paginated<T> = {
  data: T[];
  meta?: { current_page?: number; last_page?: number; total?: number };
};

function baseUrl(): string {
  return (process.env.COD_API_BASE ?? DEFAULT_BASE).replace(/\/+$/, "");
}

function apiKey(): string {
  const key = process.env.COD_API_KEY;
  if (!key) {
    throw new CodApiError(0, "missing_key", "COD_API_KEY is not configured on this environment.");
  }
  return key;
}

/**
 * One request. GETs are retried once on a network error or a 5xx; POSTs are
 * never retried here. The response body of an error is never surfaced: their
 * debug mode is on in production and the body carries stack traces and server
 * paths.
 */
async function request<T>(path: string, init: RequestInit = {}, canRetry = false): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  let response: Response;
  try {
    response = await fetch(baseUrl() + path, {
      ...init,
      signal: controller.signal,
      cache: "no-store",
      headers: {
        Accept: "application/json",
        "X-API-Key": apiKey(),
        ...(init.body ? { "Content-Type": "application/json" } : {}),
        ...(init.headers ?? {}),
      },
    });
  } catch {
    if (canRetry) return request<T>(path, init, false);
    throw new CodApiError(0, "network", "COD Solutions did not answer in time.");
  } finally {
    clearTimeout(timer);
  }

  if (response.status === 429) {
    const retryAfter = Number(response.headers.get("retry-after") ?? "");
    throw new CodApiError(
      429,
      "rate_limited",
      "COD Solutions is rate limiting us (60 requests a minute).",
      Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter : undefined,
    );
  }
  if (response.status === 401) {
    throw new CodApiError(401, "unauthorized", "COD Solutions rejected the API key.");
  }
  if (response.status === 404) {
    throw new CodApiError(404, "not_found", "Not found at COD Solutions.");
  }
  if (response.status === 422) {
    const detail = await validationMessage(response);
    throw new CodApiError(
      422,
      "bad_request",
      detail ? `COD Solutions refused the order: ${detail}` : "COD Solutions refused the request as invalid.",
      undefined,
      detail ?? undefined,
    );
  }
  if (response.status >= 500) {
    if (canRetry) return request<T>(path, init, false);
    throw new CodApiError(response.status, "server", "COD Solutions had a server error.");
  }
  if (!response.ok) {
    throw new CodApiError(response.status, "bad_request", `COD Solutions answered ${response.status}.`);
  }

  try {
    return (await response.json()) as T;
  } catch {
    throw new CodApiError(response.status, "server", "COD Solutions answered with something that is not JSON.");
  }
}

/** The whole Moroccan city table, 50 per page (their maximum). */
export async function listCities(): Promise<Array<{ id: string; name: string }>> {
  const cities: Array<{ id: string; name: string }> = [];
  let page = 1;
  for (;;) {
    const body = await request<Paginated<{ id: string; name: string }>>(
      `/cities/country/MA?limit=50&page=${page}`,
      {},
      true,
    );
    cities.push(...(body.data ?? []));
    const lastPage = body.meta?.last_page ?? page;
    if (page >= lastPage) break;
    page += 1;
  }
  return cities;
}

/** The supplier catalogue this seller account requested or had accepted. */
export async function listSellerProducts(): Promise<CodProduct[]> {
  const products: CodProduct[] = [];
  let page = 1;
  for (;;) {
    const body = await request<Paginated<CodProduct>>(
      `/products/drop/seller?limit=50&page=${page}`,
      {},
      true,
    );
    products.push(...(body.data ?? []));
    const lastPage = body.meta?.last_page ?? page;
    if (page >= lastPage) break;
    page += 1;
  }
  return products;
}

/** Exact SKU lookup in the seller catalogue; the mapping primitive. */
export async function findSellerProductBySku(sku: string): Promise<CodProduct | null> {
  const body = await request<Paginated<CodProduct>>(
    `/products/drop/seller?q=${encodeURIComponent(sku)}&limit=2`,
    {},
    true,
  );
  const match = (body.data ?? []).find((p) => p.sku === sku);
  return match ?? null;
}

export type CodOrderPayload = {
  recipient_name: string;
  recipient_phone: string;
  recipient_address?: string;
  city_name: string;
  seller_note?: string;
  items: Array<{ product_sku: string; quantity: number; total_price: number }>;
};

/**
 * Create the order at COD. Never retried here: the caller must check
 * `findOrderByNote` first, because a timeout can mean the order exists.
 */
export async function createOrder(payload: CodOrderPayload): Promise<CodOrder> {
  const body = await request<{ data: CodOrder }>("/orders", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  if (!body?.data?.id) {
    throw new CodApiError(200, "server", "COD Solutions accepted the request but returned no order id.");
  }
  return body.data;
}

export async function listOrders(): Promise<CodOrder[]> {
  const body = await request<Paginated<CodOrder>>("/orders?limit=50", {}, true);
  return body.data ?? [];
}

export async function getOrder(id: string): Promise<CodOrder> {
  const body = await request<{ data: CodOrder }>(`/orders/${encodeURIComponent(id)}`, {}, true);
  return body.data;
}

/** One label out of a state that may be an object, a bare string, or absent. */
function stateLabel(state: unknown): string | null {
  if (typeof state === "string") return state.trim() || null;
  if (state && typeof state === "object") {
    const value = state as { name?: unknown; key?: unknown; label?: unknown };
    for (const candidate of [value.name, value.key, value.label]) {
      if (typeof candidate === "string" && candidate.trim()) return candidate.trim();
    }
  }
  return null;
}

/**
 * The status COD reports for an order, as the string their own dashboard shows.
 *
 * Their payload is not uniform, and an order that arrives without a readable
 * status must not be reported as one: the seller sees "not read yet" only when
 * nothing was read at all. So this looks, in order, at the newest history entry
 * (highest id, because their history order is undocumented), at the entry's
 * `state_name`, and at a top-level state before giving up.
 */
export function readOrderStatus(order: CodOrder | null | undefined): string | null {
  if (!order) return null;
  const history = Array.isArray(order.history) ? order.history : [];

  let newest: CodOrderHistoryEntry | null = null;
  let newestId = Number.NEGATIVE_INFINITY;
  for (const entry of history) {
    if (!entry) continue;
    const id = typeof entry.id === "number" ? entry.id : Number(entry.id);
    if (!Number.isFinite(id)) continue;
    if (id > newestId) {
      newest = entry;
      newestId = id;
    }
  }
  // If no entry had a usable id, the last element is the best guess at newest.
  const candidates = newest ? [newest] : history.slice(-1);
  for (const entry of candidates) {
    const label = stateLabel(entry.state) ?? stateLabel(entry.state_name);
    if (label) return label;
  }

  return stateLabel(order.state) ?? stateLabel(order.status);
}
