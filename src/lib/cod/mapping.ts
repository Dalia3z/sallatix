/**
 * Link store products to the COD catalogue.
 *
 * Two sources, both explicit:
 *
 *   1. the product's own sku field, when COD's seller catalogue contains that
 *      exact SKU (the catalogue was imported from COD, so most rows carry it);
 *   2. COD_SKU_MAP in ./sku-list.ts, the list the publishing agent produced from
 *      its own records for the products whose names do not resemble COD's
 *      bilingual titles.
 *
 * Name matching is deliberately not used to write anything: it produced zero
 * confident matches on this catalogue and guessing is worse than leaving a
 * product unmapped.
 *
 * Writing is done in one statement and never fails the whole run on a collision:
 * a COD SKU claimed twice is two store listings of the same COD product, which
 * is reported by name instead of being half-written.
 */

import { prisma } from "@/lib/db";
import { listSellerProducts } from "./client";
import { COD_SKU_MAP, COD_SKU_UNKNOWN } from "./sku-list";

export type ApplyReport = {
  dryRun: boolean;
  candidates: number;
  wouldWrite: number;
  written: number;
  alreadyMapped: number;
  skippedDuplicate: Array<{ name: string; codSku: string; owner: string }>;
  skippedUnknown: Array<{ name: string; reason: string }>;
  skippedMissing: string[];
  mappedBefore: number;
  mappedAfter: number;
  remainingUnmapped: number;
  /** Why the store has more rows than the public catalogue. */
  byStatus: Record<string, number>;
  byModeration: Record<string, number>;
};

type Candidate = { id: string; name: string; codSku: string; source: string };

/** A SKU is a COD SKU if COD's own seller catalogue lists it. */
export async function codSkuSet(): Promise<Set<string>> {
  const products = await listSellerProducts();
  return new Set(products.map((product) => (product.sku ?? "").trim()).filter(Boolean));
}

export async function applyCodSkuMappings(options: {
  includeSkuPass: boolean;
  includeList: boolean;
  dryRun?: boolean;
}): Promise<ApplyReport> {
  const storeProducts = await prisma.product.findMany({
    select: { id: true, name: true, sku: true, codSku: true },
  });
  const byId = new Map(storeProducts.map((product) => [product.id, product]));

  const candidates: Candidate[] = [];

  if (options.includeSkuPass) {
    const known = await codSkuSet();
    for (const product of storeProducts) {
      const own = (product.sku ?? "").trim();
      if (own && known.has(own)) {
        candidates.push({ id: product.id, name: product.name, codSku: own, source: "sku" });
      }
    }
  }

  const skippedMissing: string[] = [];
  if (options.includeList) {
    for (const row of COD_SKU_MAP) {
      if (!byId.has(row.productId)) {
        skippedMissing.push(`${row.name} (${row.productId})`);
        continue;
      }
      candidates.push({ id: row.productId, name: row.name, codSku: row.codSku, source: row.source });
    }
  }

  // The same product can arrive twice: once from its own sku field and once from
  // the publishing agent's list. That is one product, not a duplicate listing, so
  // the id is deduped before any collision check runs.
  const seenIds = new Set<string>();
  const uniqueCandidates: Candidate[] = [];
  for (const candidate of candidates) {
    if (seenIds.has(candidate.id)) continue;
    seenIds.add(candidate.id);
    uniqueCandidates.push(candidate);
  }

  const statusGroups = await prisma.product.groupBy({ by: ["status"], _count: { _all: true } });
  const moderationGroups = await prisma.product.groupBy({
    by: ["moderationStatus"],
    _count: { _all: true },
  });
  const byStatus: Record<string, number> = Object.fromEntries(
    statusGroups.map((group) => [group.status, group._count._all]),
  );
  const byModeration: Record<string, number> = Object.fromEntries(
    moderationGroups.map((group) => [group.moderationStatus, group._count._all]),
  );

  const report: ApplyReport = {
    dryRun: options.dryRun === true,
    candidates: uniqueCandidates.length,
    wouldWrite: 0,
    written: 0,
    alreadyMapped: 0,
    skippedDuplicate: [],
    skippedUnknown: COD_SKU_UNKNOWN.map((row) => ({ name: row.name, reason: row.reason })),
    skippedMissing,
    mappedBefore: storeProducts.filter((product) => product.codSku).length,
    mappedAfter: 0,
    remainingUnmapped: 0,
    byStatus,
    byModeration,
  };

  // Who already owns a COD SKU, and which rows are already mapped.
  const owner = new Map<string, string>();
  for (const product of storeProducts) {
    if (product.codSku) owner.set(product.codSku, product.name);
  }

  const toWrite: Candidate[] = [];
  const seen = new Set<string>();
  for (const candidate of uniqueCandidates) {
    const product = byId.get(candidate.id)!;
    if (product.codSku) {
      report.alreadyMapped += 1;
      continue;
    }
    const existingOwner = owner.get(candidate.codSku);
    if (existingOwner) {
      report.skippedDuplicate.push({ name: candidate.name, codSku: candidate.codSku, owner: existingOwner });
      continue;
    }
    if (seen.has(candidate.codSku)) {
      const first = toWrite.find((write) => write.codSku === candidate.codSku);
      report.skippedDuplicate.push({
        name: candidate.name,
        codSku: candidate.codSku,
        owner: first ? first.name : "another product in this run",
      });
      continue;
    }
    seen.add(candidate.codSku);
    toWrite.push(candidate);
  }

  report.wouldWrite = toWrite.length;

  if (toWrite.length > 0 && options.dryRun !== true) {
    const placeholders = toWrite.map((_, index) => `($${index * 2 + 1}::text, $${index * 2 + 2}::text)`).join(", ");
    const params = toWrite.flatMap((candidate) => [candidate.id, candidate.codSku]);
    try {
      // One statement: 500 rows take milliseconds and the route stays well
      // inside the function limit. codSku IS NULL keeps a concurrent run from
      // overwriting a value written since we read it.
      report.written = await prisma.$executeRawUnsafe(
        `UPDATE "products" AS p SET "codSku" = v.sku
           FROM (VALUES ${placeholders}) AS v(id, sku)
          WHERE p."id" = v.id AND p."codSku" IS NULL`,
        ...params,
      );
    } catch (error) {
      // The bulk statement is all-or-nothing; fall back to row by row so one
      // collision cannot lose the other 499.
      console.error("[cod] bulk mapping failed, writing row by row:", error instanceof Error ? error.message : error);
      for (const candidate of toWrite) {
        try {
          await prisma.product.update({
            where: { id: candidate.id },
            data: { codSku: candidate.codSku },
          });
          report.written += 1;
        } catch {
          report.skippedDuplicate.push({
            name: candidate.name,
            codSku: candidate.codSku,
            owner: "already taken (unique constraint)",
          });
        }
      }
    }
  }

  const after = await prisma.product.findMany({ select: { codSku: true } });
  report.mappedAfter = after.filter((product) => product.codSku).length;
  report.remainingUnmapped = after.length - report.mappedAfter;
  if (report.dryRun) {
    // In a dry run mappedAfter is the current state; say what it would become.
    report.mappedAfter += report.wouldWrite;
    report.remainingUnmapped = after.length - report.mappedAfter;
  }
  return report;
}
