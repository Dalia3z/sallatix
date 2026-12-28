/**
 * What this visitor has looked at, kept in their own browser.
 *
 * The store has no account requirement and the home page is cached and served
 * identically to everyone, so nothing here ever reaches the server: the
 * categories and products a visitor opened live in localStorage under two keys,
 * and only the browser that made them can read them.
 *
 * The lists are capped: an unbounded history would grow forever and the oldest
 * entries are the least interesting anyway.
 */
const VIEWED_KEY = "sallatix:viewed";
const CATEGORIES_KEY = "sallatix:categories";

const MAX_VIEWED = 24;
const MAX_CATEGORIES = 6;

function readList(key: string): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((value): value is string => typeof value === "string" && value.length > 0);
  } catch {
    // A corrupted or disabled storage must never break a page: the visitor is
    // simply treated as new.
    return [];
  }
}

function writeList(key: string, values: string[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(values));
  } catch {
    // Private mode or a full quota: personalisation is a bonus, not a feature
    // the page depends on.
  }
}

function push(key: string, value: string, max: number): void {
  const current = readList(key).filter((entry) => entry !== value);
  current.unshift(value);
  writeList(key, current.slice(0, max));
}

/** Remember that a product page was opened. */
export function recordProductView(slug: string): void {
  if (!slug) return;
  push(VIEWED_KEY, slug, MAX_VIEWED);
}

/** Remember that a category page was opened. */
export function recordCategoryView(slug: string): void {
  if (!slug) return;
  push(CATEGORIES_KEY, slug, MAX_CATEGORIES);
}

/** The products this browser opened, most recent first. */
export function readViewedProducts(): string[] {
  return readList(VIEWED_KEY);
}

/** The categories this browser opened, most recent first. */
export function readViewedCategories(): string[] {
  return readList(CATEGORIES_KEY);
}
