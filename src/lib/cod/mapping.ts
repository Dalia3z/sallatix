/**
 * Match store products to the COD catalogue.
 *
 * The store's own sku field carries the COD SKU for most products, because the
 * catalogue was imported from COD. The rest have a cuid or nothing, and the only
 * link left is the name - and the names do not look alike: COD's are bilingual,
 * usually Arabic plus English or French, with extra words the store trimmed.
 *
 * So the passes are, most certain first:
 *
 *   1. a sku that is already a COD SKU (13 uppercase hex);
 *   2. an exact match on the normalised name, when it is unique at COD;
 *   3. containment: every meaningful word of the store name appears in the COD
 *      name. COD's extra words (Arabic, English, marketing) do not count against
 *      a match, which is exactly what Jaccard got wrong - it scored 0 for names
 *      that are a subset of the COD title.
 *
 * Anything below that, or ambiguous between two COD products, stays null and is
 * reported with its best candidate so a human can decide.
 */

import { prisma } from "@/lib/db";
import { listSellerProducts, type CodProduct } from "./client";

const COD_SKU = /^[0-9A-F]{13}$/;
const ARABIC = /[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]/g;
const STOPWORDS = new Set([
  "de", "du", "des", "la", "le", "les", "un", "une", "pour", "avec", "et", "en", "au", "aux",
  "the", "and", "for", "with", "set", "pcs", "piece", "pieces", "nouveau", "new",
]);

/** Latin words only: the Arabic half of a COD title is not a matching signal. */
export function nameTokens(value: string): string[] {
  return value
    .replace(ARABIC, " ")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .split(" ")
    .map((word) => word.trim())
    .filter((word) => word.length > 1 && !STOPWORDS.has(word));
}

export function normaliseName(value: string): string {
  return nameTokens(value).join(" ");
}

export type MappingReport = {
  storeProducts: number;
  codProducts: number;
  alreadyMapped: number;
  matchedBySku: number;
  matchedExact: number;
  matchedSimilar: number;
  ambiguous: number;
  unmatched: Array<{ name: string; bestCandidate: string | null; score: number }>;
  applied: boolean;
  written: number;
  examples: Array<{ store: string; cod: string; sku: string; how: string }>;
};

type Candidate = { product: CodProduct; score: number };

export async function mapCatalogueToCod(options: {
  apply: boolean;
  /** "sku" writes only the matches proven by the product's own COD SKU. */
  only?: "sku" | "all";
}): Promise<MappingReport> {
  const [codProducts, storeProducts] = await Promise.all([
    listSellerProducts(),
    prisma.product.findMany({ select: { id: true, name: true, sku: true, codSku: true } }),
  ]);

  const bySku = new Map<string, CodProduct>();
  const byName = new Map<string, CodProduct[]>();
  const codTokens = new Map<string, Set<string>>();
  for (const product of codProducts) {
    if (product.sku) bySku.set(product.sku.toUpperCase(), product);
    const key = normaliseName(product.name ?? "");
    if (!key) continue;
    const bucket = byName.get(key);
    if (bucket) bucket.push(product);
    else byName.set(key, [product]);
    codTokens.set(product.sku, new Set(nameTokens(product.name ?? "")));
  }

  const report: MappingReport = {
    storeProducts: storeProducts.length,
    codProducts: codProducts.length,
    alreadyMapped: storeProducts.filter((p) => p.codSku).length,
    matchedBySku: 0,
    matchedExact: 0,
    matchedSimilar: 0,
    ambiguous: 0,
    unmatched: [],
    applied: options.apply,
    written: 0,
    examples: [],
  };

  const writes: Array<{ id: string; codSku: string }> = [];
  const skuOnly = new Set<string>();

  for (const product of storeProducts) {
    if (product.codSku) continue; // already mapped, never overwritten
    const ownSku = (product.sku ?? "").trim().toUpperCase();
    const storeTokens = nameTokens(product.name);

    let match: CodProduct | undefined;
    let how = "";

    if (COD_SKU.test(ownSku) && bySku.has(ownSku)) {
      match = bySku.get(ownSku);
      how = "sku";
      skuOnly.add(product.id);
      report.matchedBySku += 1;
    } else {
      const exact = byName.get(normaliseName(product.name));
      if (exact && exact.length === 1) {
        match = exact[0];
        how = "name";
        report.matchedExact += 1;
      } else if (storeTokens.length >= 3) {
        // Containment: how much of the store name the COD title carries.
        const wanted = new Set(storeTokens);
        let best: Candidate | null = null;
        let second: Candidate | null = null;
        let tied = 0;
        for (const candidate of codProducts) {
          const tokens = codTokens.get(candidate.sku);
          if (!tokens) continue;
          let shared = 0;
          for (const word of wanted) if (tokens.has(word)) shared += 1;
          const score = shared / wanted.size;
          if (!best || score > best.score) {
            second = best;
            best = { product: candidate, score };
            tied = 1;
          } else if (score === best.score) {
            tied += 1;
          } else if (!second || score > second.score) {
            second = { product: candidate, score };
          }
        }
        const unique = tied === 1 && best !== null;
        const clearlyBetter = !second || best!.score - second.score >= 0.05;
        if (best && best.score >= 0.85 && unique && clearlyBetter) {
          match = best.product;
          how = "similar";
          report.matchedSimilar += 1;
        } else if (best && best.score >= 0.85) {
          // Two COD products fit equally well: not our call to make.
          report.ambiguous += 1;
          report.unmatched.push({
            name: product.name,
            bestCandidate: best.product.name ?? null,
            score: Math.round(best.score * 100) / 100,
          });
          continue;
        } else {
          report.unmatched.push({
            name: product.name,
            bestCandidate: best?.product.name ?? null,
            score: best ? Math.round(best.score * 100) / 100 : 0,
          });
          continue;
        }
      }
    }

    if (!match) {
      // A one or two word name is too generic to match on similarity, and it
      // lands here rather than being guessed at.
      report.unmatched.push({ name: product.name, bestCandidate: null, score: 0 });
      continue;
    }
    writes.push({ id: product.id, codSku: match.sku });
    if (report.examples.length < 15) {
      report.examples.push({
        store: product.name.slice(0, 70),
        cod: (match.name ?? "").slice(0, 70),
        sku: match.sku,
        how,
      });
    }
  }

  if (options.apply) {
    const allowed = options.only === "sku" ? writes.filter((write) => skuOnly.has(write.id)) : writes;
    for (const write of allowed) {
      await prisma.product.update({ where: { id: write.id }, data: { codSku: write.codSku } });
    }
    report.written = allowed.length;
  }

  return report;
}
