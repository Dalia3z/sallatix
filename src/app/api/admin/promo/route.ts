import { NextResponse } from "next/server";
import { revalidateCatalogue } from "@/lib/catalog/revalidate";
import { prisma } from "@/lib/db";
import { getAuthContext } from "@/lib/auth/authorize";
import { PROMO_FLOOR_MINOR, PROMO_PLAN } from "@/lib/admin/promo-plan";

/**
 * One-off application of the December 2026 genuine-discount promo.
 *
 * POST /api/admin/promo            dry run: reports every change, writes nothing
 * POST /api/admin/promo?apply=1    sets the sale price on each product
 * POST /api/admin/promo?revert=1   clears the sale price on each product
 *
 * SUPER_ADMIN only, checked on the server. Every row is validated before it is
 * written: the regular price must still be the one the plan was computed
 * against, the sale price must be strictly lower than it, and the margin after
 * the supplier cost and the fee stack must stay at or above the floor. A row
 * that fails any of those is refused and reported, never forced.
 *
 * Only `salePriceMinor` is written. No regular price, name, description,
 * stock, status or image is touched, so reverting is a data change and the
 * struck-through price the buyer sees is always the real current price.
 */
export const dynamic = "force-dynamic";

type Row = {
  slug: string;
  name: string;
  action: string;
  regularNow: number | null;
  saleNow: number | null;
  salePlanned: number;
  margin: number;
  status: string | null;
  result: string;
};

export async function POST(request: Request) {
  const ctx = await getAuthContext();
  if (!ctx) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  if (ctx.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "SUPER_ADMIN only.", role: ctx.role }, { status: 403 });
  }

  const url = new URL(request.url);
  const apply = url.searchParams.get("apply") === "1";
  const revert = url.searchParams.get("revert") === "1";

  const ids = PROMO_PLAN.map((item) => item.id);
  const current = await prisma.product.findMany({
    where: { id: { in: ids } },
    select: { id: true, priceMinor: true, salePriceMinor: true, status: true },
  });
  const byId = new Map(current.map((row) => [row.id, row]));

  const rows: Row[] = [];
  let written = 0;

  for (const item of PROMO_PLAN) {
    const live = byId.get(item.id);
    const row: Row = {
      slug: item.slug,
      name: item.name,
      action: revert ? "revert" : "discount",
      regularNow: live?.priceMinor ?? null,
      saleNow: live?.salePriceMinor ?? null,
      salePlanned: revert ? item.regularMinor : item.salePriceMinor,
      margin: item.marginMinor,
      status: live?.status ?? null,
      result: "planned",
    };

    if (!live) {
      row.result = "missing";
      rows.push(row);
      continue;
    }

    if (revert) {
      if (apply) {
        await prisma.product.update({
          where: { id: item.id },
          data: { salePriceMinor: null },
        });
        written += 1;
        row.result = "sale price cleared";
      } else {
        row.result = "would clear the sale price";
      }
      rows.push(row);
      continue;
    }

    // A product that is not on sale to the public cannot carry a discount.
    if (live.status !== "PUBLISHED") {
      row.result = "refused: product is not published";
      rows.push(row);
      continue;
    }

    // The struck-through price is whatever the product costs right now. If that
    // is not the price the plan was computed against, the discount would be a
    // different one than the approved set, so refuse rather than drift.
    if (live.priceMinor !== item.regularMinor) {
      row.result = "refused: regular price moved since the plan";
      rows.push(row);
      continue;
    }

    if (item.salePriceMinor >= item.regularMinor) {
      row.result = "refused: sale price is not lower than the regular price";
      rows.push(row);
      continue;
    }

    const margin = item.salePriceMinor - item.costMinor - item.feeMinor;
    if (margin < PROMO_FLOOR_MINOR) {
      row.result = "refused: below the margin floor";
      rows.push(row);
      continue;
    }
    row.margin = margin;

    if (live.salePriceMinor === item.salePriceMinor) {
      row.result = "already set";
      rows.push(row);
      continue;
    }

    if (apply) {
      await prisma.product.update({
        where: { id: item.id },
        data: { salePriceMinor: item.salePriceMinor },
      });
      written += 1;
      row.result = "discounted";
    } else {
      row.result = "would discount";
    }
    rows.push(row);
  }

  if (apply && written > 0) {
    // A sale price is a price: the struck-through price and the discounted one
    // have to change together on every surface that shows either.
    revalidateCatalogue(
      rows
        .filter((row) => row.result === "discounted" || row.result === "sale price cleared")
        .map((row) => row.slug),
    );
  }

  const counts = rows.reduce<Record<string, number>>((acc, row) => {
    acc[row.result] = (acc[row.result] ?? 0) + 1;
    return acc;
  }, {});

  return NextResponse.json(
    {
      mode: revert ? "revert" : "promo",
      applied: apply,
      written,
      floorMinor: PROMO_FLOOR_MINOR,
      counts,
      rows,
    },
    { headers: { "Cache-Control": "private, no-store, max-age=0, must-revalidate" } },
  );
}
