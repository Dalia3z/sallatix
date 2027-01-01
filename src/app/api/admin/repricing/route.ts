import { NextResponse } from "next/server";
import { revalidateCatalogue } from "@/lib/catalog/revalidate";
import { prisma } from "@/lib/db";
import { getAuthContext } from "@/lib/auth/authorize";
import { REPRICING_PLAN } from "@/lib/admin/repricing-plan";
import { REPRICING_PLAN_HERODROP } from "@/lib/admin/repricing-plan-herodrop";

/**
 * One-off application of the December 2026 repricing plan.
 *
 * POST /api/admin/repricing            dry run: reports every change, writes nothing
 * POST /api/admin/repricing?apply=1    applies the plan
 * POST /api/admin/repricing?revert=1   puts every touched product back as it was
 *
 * SUPER_ADMIN only, checked on the server. Every row is validated before it is
 * written: a new price can never land below the plan's margin floor, and an
 * increase can never lower a price.
 */
export const dynamic = "force-dynamic";

type Row = {
  id: string;
  slug: string;
  name: string;
  action: string;
  from: number | null;
  to: number | null;
  salePrice: number | null;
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
  // plan=2 is the HeroDrop correction pass; default is the first plan.
  const plan = url.searchParams.get("plan") === "2" ? REPRICING_PLAN_HERODROP : REPRICING_PLAN;

  const ids = plan.map((item) => item.id);
  const current = await prisma.product.findMany({
    where: { id: { in: ids } },
    select: { id: true, priceMinor: true, salePriceMinor: true, status: true },
  });
  const byId = new Map(current.map((row) => [row.id, row]));

  const rows: Row[] = [];
  let written = 0;

  for (const item of plan) {
    const live = byId.get(item.id);
    const row: Row = {
      id: item.id,
      slug: item.slug,
      name: item.name,
      action: item.action,
      from: live?.priceMinor ?? null,
      to: item.priceMinor,
      salePrice: item.salePriceMinor,
      status: item.status,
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
          data: { priceMinor: item.beforeMinor, salePriceMinor: null, status: "PUBLISHED" },
        });
        written += 1;
      }
      row.to = item.beforeMinor;
      row.salePrice = null;
      row.status = "PUBLISHED";
      row.result = apply ? "reverted" : "would revert";
      rows.push(row);
      continue;
    }

    if (item.action === "raise") {
      if (item.floorMinor !== null && item.priceMinor < item.floorMinor) {
        row.result = "refused: below the margin floor";
        rows.push(row);
        continue;
      }
      if (item.priceMinor <= live.priceMinor) {
        row.result = "refused: not an increase";
        rows.push(row);
        continue;
      }
      if (apply) {
        await prisma.product.update({
          where: { id: item.id },
          data: { priceMinor: item.priceMinor, salePriceMinor: null },
        });
        written += 1;
      }
      row.result = apply ? "raised" : "would raise";
    } else if (item.action === "drop") {
      if (apply) {
        await prisma.product.update({ where: { id: item.id }, data: { status: "ARCHIVED" } });
        written += 1;
      }
      row.result = apply ? "archived" : "would archive";
    }

    rows.push(row);
  }

  if (apply && written > 0) {
    // Every row this run wrote, so the page of each repriced article is rebuilt
    // along with the home pages, the rayons and the listing. One purge for the
    // whole run: 200 pages rebuilt one by one is what left the shop quoting two
    // prices for the same article while the run was being read.
    revalidateCatalogue(
      rows
        .filter((row) => row.result === "raised" || row.result === "reverted" || row.result === "archived")
        .map((row) => row.slug),
    );
  }

  const counts = rows.reduce<Record<string, number>>((acc, row) => {
    acc[row.result] = (acc[row.result] ?? 0) + 1;
    return acc;
  }, {});

  return NextResponse.json(
    { plan: plan === REPRICING_PLAN_HERODROP ? 2 : 1, mode: revert ? "revert" : "plan", applied: apply, written, counts, rows },
    { headers: { "Cache-Control": "private, no-store, max-age=0, must-revalidate" } },
  );
}
