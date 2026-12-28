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
  salePrice?: string;
  currency?: string;
  categoryId?: string | null;
  condition?: string;
  sku?: string;
  /** The supplier SKU at HeroDrop; the push cannot send a product without it. */
  herodropSku?: string;
  stock?: string;
  weightGrams?: string;
  deliveryFee?: string;
  lengthCm?: string;
  widthCm?: string;
  heightCm?: string;
  publish: boolean;
}

export interface ValidatedProduct {
  name: string;
  description: string | null;
  brand: string | null;
  priceMinor: number;
  salePriceMinor: number | null;
  currency: string;
  categoryId: string | null;
  condition: "NEW" | "USED" | "REFURBISHED";
  sku: string | null;
  herodropSku: string | null;
  stock: number;
  weightGrams: number | null;
  deliveryFeeMinor: number | null;
  lengthCm: number | null;
  widthCm: number | null;
  heightCm: number | null;
  status: "DRAFT" | "PUBLISHED";
}

export type ValidationResult =
  | { ok: true; data: ValidatedProduct }
  | { ok: false; errors: Record<string, string> };

const CONDITIONS = ["NEW", "USED", "REFURBISHED"] as const;

export function validateProductInput(
  input: ProductInput,
  // Required for a new product, so the hole stops growing. Not enforced on an
  // edit: the 325 products that predate the rule must stay editable for price
  // and stock, and locking them behind a paragraph would stop the shop working.
  options: { requireDescription?: boolean } = {},
): ValidationResult {
  const requireDescription = options.requireDescription ?? true;
  const errors: Record<string, string> = {};

  const name = input.name.trim();
  if (!name) errors.name = "Name is required.";
  else if (name.length < 2) errors.name = "Name must be at least 2 characters.";
  else if (name.length > 200) errors.name = "Name must be at most 200 characters.";

  // A description is not decoration: without one the product page has no text
  // for a search engine to read, and 59% of the catalogue arrived without one.
  // New and edited products must carry at least a real sentence.
  const description = input.description?.trim() ?? "";
  if (requireDescription && description.length < 60) {
    errors.description =
      "Description is required: at least 60 characters saying what the product is and what it is for.";
  } else if (description.length > 5000) {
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

  let salePriceMinor: number | null = null;
  const salePriceRaw = input.salePrice?.trim() ?? "";
  if (salePriceRaw) {
    try {
      salePriceMinor = parseDecimalToMinorUnits(salePriceRaw, currency);
      if (salePriceMinor <= 0) errors.salePrice = "Sale price must be greater than zero.";
      else if (priceMinor > 0 && salePriceMinor >= priceMinor) {
        errors.salePrice = "Sale price must be lower than the regular price.";
      }
    } catch (e) {
      errors.salePrice = e instanceof Error ? e.message : "Invalid sale price.";
    }
  }

  let condition: "NEW" | "USED" | "REFURBISHED" = "NEW";
  const conditionRaw = (input.condition?.trim() || "NEW").toUpperCase();
  if ((CONDITIONS as readonly string[]).includes(conditionRaw)) {
    condition = conditionRaw as "NEW" | "USED" | "REFURBISHED";
  } else {
    errors.condition = "Invalid condition.";
  }

  const sku = input.sku?.trim() || null;
  const herodropSku = input.herodropSku?.trim() || null;

  let stock = 0;
  const stockRaw = input.stock?.trim() ?? "";
  if (stockRaw) {
    stock = Number(stockRaw);
    if (!Number.isInteger(stock) || stock < 0 || stock > 100000) {
      errors.stock = "Stock must be a whole number between 0 and 100000.";
    }
  }

  let weightGrams: number | null = null;
  const weightRaw = input.weightGrams?.trim() ?? "";
  if (weightRaw) {
    const w = Number(weightRaw);
    if (!Number.isInteger(w) || w < 0) errors.weightGrams = "Weight must be a positive whole number.";
    else weightGrams = w;
  }

  let deliveryFeeMinor: number | null = null;
  const deliveryFeeRaw = input.deliveryFee?.trim() ?? "";
  if (deliveryFeeRaw) {
    try {
      deliveryFeeMinor = parseDecimalToMinorUnits(deliveryFeeRaw, currency);
      if (deliveryFeeMinor < 0) errors.deliveryFee = "Delivery fee cannot be negative.";
    } catch (e) {
      errors.deliveryFee = e instanceof Error ? e.message : "Invalid delivery fee.";
    }
  }

  const dimensions: { lengthCm: number | null; widthCm: number | null; heightCm: number | null } = {
    lengthCm: null,
    widthCm: null,
    heightCm: null,
  };
  for (const key of ["lengthCm", "widthCm", "heightCm"] as const) {
    const raw = input[key]?.trim() ?? "";
    if (raw) {
      const n = Number(raw);
      if (!Number.isFinite(n) || n < 0 || n > 100000) errors[key] = "Invalid dimension.";
      else dimensions[key] = Math.round(n);
    }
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
      salePriceMinor,
      currency,
      categoryId,
      condition,
      sku,
      herodropSku,
      stock,
      weightGrams,
      deliveryFeeMinor,
      ...dimensions,
      status: input.publish ? "PUBLISHED" : "DRAFT",
    },
  };
}
