/**
 * URL slug utilities (pure).
 */
import { randomBytes } from "node:crypto";

/**
 * Normalize a human string into a URL-safe slug.
 *
 * - lowercase + Unicode NFKD normalization
 * - strips combining diacritics (é -> e)
 * - non [a-z0-9] runs become a single hyphen
 * - leading/trailing hyphens removed
 *
 * Non-Latin scripts (e.g. Arabic) yield an empty string; callers must fall back
 * to a generated slug in that case.
 */
export function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** Fallback slug base when `slugify` produces nothing usable. */
export const FALLBACK_SLUG_BASE = "item";

export function randomSlugSuffix(): string {
  return randomBytes(3).toString("hex"); // 6 hex chars
}

/** Produce a slug for a given name, never returning an empty string. */
export function slugFromName(name: string): string {
  const base = slugify(name) || FALLBACK_SLUG_BASE;
  return base;
}
