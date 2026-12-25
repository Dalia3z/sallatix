/**
 * Match store products to the COD catalogue.
 *
 * The store has no COD identifier anywhere: the only link is the product name.
 * So this maps in three passes, most certain first, and reports everything it
 * could not match instead of guessing:
 *
 *   1. a product whose own sku field is already a COD SKU (13 uppercase hex);
 *   2. an exact match on the normalised name;
 *   3. a token-set match at 0.9 or above, which tolerates word order and
 *      punctuation but not a different product.
 *
 * Anything below that stays null and is listed for a human to look at.
 */

import { prisma } from "@/lib/db";
import { listSellerProducts, type CodProduct } from "./client";

const COD_SKU = /^[0-9A-F]{13}$/;

export function normaliseName(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function tokens(value: string): Set<string> {
  return new Set(normaliseName(value).split(" ").filter((word) => word.length > 1));
}

function jaccard(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let shared = 0;
  for (const word of a) if (b.has(word)) shared += 1;
  return shared / (a.size + b.size - shared);
}

export type MappingReport = {
  storeProducts: number;
  codProducts: number;
  matchedBySku: number;
  matchedExact: number;
  matchedSimilar: number;
  unmatched: Array<{ id: string; name: string }>;
  applied: boolean;
  examples: Array<{ store: string; cod: string; how: string }>;
};

export async function mapCatalogueToCod(options: { apply: boolean }): Promise<MappingReport> {
  const [codProducts, storeProducts] = await Promise.all([
    listSellerProducts(),
    prisma.product.findMany({ select: { id: true, name: true, sku: true, codSku: true } }),
  ]);

  const bySku = new Map<string, CodProduct>();
  const byName = new Map<string, CodProduct[]>();
  for (const product of codProducts) {
    if (product.sku) bySku.set(product.sku.toUpperCase(), product);
    const key = normaliseName(product.name ?? "");
    if (!key) continue;
    const bucket = byName.get(key);
    if (bucket) bucket.push(product);
    else byName.set(key, [product]);
  }

  const report: MappingReport = {
    storeProducts: storeProducts.length,
    codProducts: codProducts.length,
    matchedBySku: 0,
    matchedExact: 0,
    matchedSimilar: 0,
    unmatched: [],
    applied: options.apply,
    examples: [],
  };

  const writes: Array<{ id: string; codSku: string }> = [];

  for (const product of storeProducts) {
    if (product.codSku) continue; // already mapped, never overwritten
    const ownSku = (product.sku ?? "").trim().toUpperCase();
    let match: CodProduct | undefined;
    let how = "";

    if (COD_SKU.test(ownSku) && bySku.has(ownSku)) {
      match = bySku.get(ownSku);
      how = "sku";
      report.matchedBySku += 1;
    } else {
      const exact = byName.get(normaliseName(product.name));
      if (exact && exact.length === 1) {
        match = exact[0];
        how = "name";
        report.matchedExact += 1;
      } else if (!exact || exact.length === 0) {
        const target = tokens(product.name);
        let best: { product: CodProduct; score: number } | null = null;
        for (const candidate of codProducts) {
          const score = jaccard(target, tokens(candidate.name ?? ""));
          if (!best || score > best.score) best = { product: candidate, score };
        }
        if (best && best.score >= 0.9) {
          match = best.product;
          how = "similar";
          report.matchedSimilar += 1;
        }
      }
    }

    if (!match) {
      report.unmatched.push({ id: product.id, name: product.name });
      continue;
    }
    writes.push({ id: product.id, codSku: match.sku });
    if (report.examples.length < 8) {
      report.examples.push({ store: product.name.slice(0, 60), cod: match.sku, how });
    }
  }

  if (options.apply) {
    for (const write of writes) {
      await prisma.product.update({ where: { id: write.id }, data: { codSku: write.codSku } });
    }
  }

  return report;
}
