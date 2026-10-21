/**
 * Server-side product input validation.
 *
 * The browser is never trusted for price, slug, or seller identity. Prices are
 * parsed into integer minor units via the money domain module.
 */
import {
  DEFAULT_CURRENCY,
  getMinorUnitExponent,
  parseDecimalToMinorUnits,
} from "@/lib/domain/money";

export interface ProductInput {
  name: string;
  description?: string;
  brand?: string;
  price: string;
  currency?: string;
  categoryId?: string | null;
  publish: boolean;
}

export interface ValidatedProduct {
  name: string;
  description: string | null;
  brand: string | null;
  priceMinor: number;
  currency: string;
  categoryId: string | null;
  status: "DRAFT" | "PUBLISHED";
}

export type ValidationResult =
  | { ok: true; data: ValidatedProduct }
  | { ok: false; errors: Record<string, string> };

export function validateProductInput(input: ProductInput): ValidationResult {
  const errors: Record<string, string> = {};

  const name = input.name.trim();
  if (!name) errors.name = "Name is required.";
  else if (name.length < 2) errors.name = "Name must be at least 2 characters.";
  else if (name.length > 200) errors.name = "Name must be at most 200 characters.";

  const description = input.description?.trim() ?? "";
  if (description.length > 5000) {
    errors.description = "Description must be at most 5000 characters.";
  }
  const brand = input.brand?.trim() ?? "";

  const currency = (input.currency?.trim() || DEFAULT_CURRENCY).toUpperCase();
  try {
    getMinorUnitExponent(currency);
  } catch {
    errors.currency = "Unsupported currency.";
  }

  let priceMinor = 0;
  try {
    priceMinor = parseDecimalToMinorUnits(input.price, currency);
    if (priceMinor <= 0) errors.price = "Price must be greater than zero.";
  } catch (e) {
    errors.price = e instanceof Error ? e.message : "Invalid price.";
  }

  const categoryId = input.categoryId?.trim() || null;

  if (Object.keys(errors).length > 0) return { ok: false, errors };

  return {
    ok: true,
    data: {
      name,
      description: description || null,
      brand: brand || null,
      priceMinor,
      currency,
      categoryId,
      status: input.publish ? "PUBLISHED" : "DRAFT",
    },
  };
}
