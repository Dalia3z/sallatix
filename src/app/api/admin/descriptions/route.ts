import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { getAuthContext } from "@/lib/auth/authorize";
import { DESCRIPTION_PLAN } from "@/lib/admin/description-plan";
import {
  MIN_DESCRIPTION_CHARS,
  isArabicIndexable,
  isIndexable,
  shownDescription,
} from "@/lib/seo/indexability";

/**
 * One-off application of the written product descriptions.
 *
 * POST /api/admin/descriptions            dry run: reports every change, writes nothing
 * POST /api/admin/descriptions?apply=1    writes the description of every row in the plan
 * POST /api/admin/descriptions?revert=1   puts every touched record back exactly as it was
 *
 * SUPER_ADMIN only, checked on the server. It writes one column and nothing
 * else: no name, price, category, image, stock or status is touched. A row is
 * skipped rather than written when the record no longer holds the value the
 * plan recorded as `before`, so an edit made in the dashboard between writing
 * the copy and applying it is never overwritten.
 */
export const dynamic = "force-dynamic";

type Row = {
  slug: string;
  action: "write" | "revert" | "skip";
  from: string;
  to: string;
  result: string;
};

function preview(text: string | null): string {
  const value = (text ?? "").replace(/\s+/g, " ").trim();
  return value.length > 90 ? `${value.slice(0, 90)}…` : value;
}

export async function POST(request: Request) {
  const ctx = await getAuthContext();
  if (!ctx) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }
  if (ctx.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "SUPER_ADMIN only.", role: ctx.role }, { status: 403 });
  }

  const url = new URL(request.url);
  const apply = url.searchParams.get("apply") === "1";
  const revert = url.searchParams.get("revert") === "1";

  const slugs = DESCRIPTION_PLAN.map((item) => item.slug);
  const live = await prisma.product.findMany({
    where: { slug: { in: slugs } },
    select: { id: true, slug: true, description: true },
  });
  const bySlug = new Map(live.map((row) => [row.slug, row]));

  const rows: Row[] = [];
  let written = 0;

  for (const item of DESCRIPTION_PLAN) {
    const record = bySlug.get(item.slug);
    if (!record) {
      rows.push({ slug: item.slug, action: "skip", from: "", to: "", result: "no product with that slug" });
      continue;
    }
    const current = (record.description ?? "").trim();
    const before = (item.before ?? "").trim();
    const after = item.after.trim();

    if (revert) {
      if (current !== after) {
        rows.push({
          slug: item.slug,
          action: "skip",
          from: preview(current),
          to: preview(before),
          result: "record no longer holds the written copy, left alone",
        });
        continue;
      }
      if (apply) {
        await prisma.product.update({
          where: { id: record.id },
          data: { description: item.before ?? null },
        });
        written += 1;
      }
      rows.push({ slug: item.slug, action: "revert", from: preview(current), to: preview(before), result: apply ? "reverted" : "would revert" });
      continue;
    }

    // A one-liner is replaced; anything already substantial is left alone.
    const replaceable = before === "" || before.length < 120;
    if (!replaceable) {
      rows.push({ slug: item.slug, action: "skip", from: preview(current), to: preview(after), result: "description already substantial, left alone" });
      continue;
    }
    if (current !== before) {
      rows.push({ slug: item.slug, action: "skip", from: preview(current), to: preview(after), result: "record changed since the plan was written, left alone" });
      continue;
    }
    if (after.length < 60) {
      rows.push({ slug: item.slug, action: "skip", from: preview(current), to: preview(after), result: "copy is too short to write" });
      continue;
    }
    if (apply) {
      await prisma.product.update({ where: { id: record.id }, data: { description: item.after } });
      written += 1;
    }
    rows.push({ slug: item.slug, action: "write", from: preview(current), to: preview(after), result: apply ? "written" : "would write" });
  }

  if (apply) {
    revalidatePath("/products");
    revalidatePath("/ar/products");
    // The sitemap is the other place the indexability rule is read. Refreshing it
    // here means a description written now is in the sitemap now, instead of up
    // to an hour later, so the two can never be quoted against each other.
    revalidatePath("/sitemap.xml");
  }

  return NextResponse.json({
    mode: revert ? "revert" : apply ? "apply" : "dry-run",
    planned: DESCRIPTION_PLAN.length,
    written,
    rows,
  });
}

/**
 * Read-only census of the catalogue, so the numbers a report quotes come from
 * the database rather than from a paginated screen.
 *
 * GET /api/admin/descriptions returns counts by status and moderation, how many
 * live products have no category, and the merchant spread. It writes nothing.
 */
export async function GET() {
  const ctx = await getAuthContext();
  if (!ctx) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  if (ctx.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "SUPER_ADMIN only.", role: ctx.role }, { status: 403 });
  }

  const [total, published, approved, live, byStatus, byModeration, liveNoCategory, byMerchant] =
    await Promise.all([
      prisma.product.count(),
      prisma.product.count({ where: { status: "PUBLISHED" } }),
      prisma.product.count({ where: { moderationStatus: "APPROVED" } }),
      prisma.product.count({ where: { status: "PUBLISHED", moderationStatus: "APPROVED" } }),
      prisma.product.groupBy({ by: ["status"], _count: { _all: true } }),
      prisma.product.groupBy({ by: ["moderationStatus"], _count: { _all: true } }),
      prisma.product.count({
        where: { status: "PUBLISHED", moderationStatus: "APPROVED", categoryId: null },
      }),
      prisma.product.groupBy({
        by: ["merchantId"],
        where: { status: "PUBLISHED", moderationStatus: "APPROVED" },
        _count: { _all: true },
      }),
    ]);

  // The count a report may quote: read from the same predicate the page's
  // robots tag and the sitemap read, against the description the page renders.
  const liveProducts = await prisma.product.findMany({
    where: { status: "PUBLISHED", moderationStatus: "APPROVED" },
    select: { slug: true, description: true, priceMinor: true, name: true },
  });
  const frIndexable = liveProducts.filter((row) => isIndexable(row.slug, row.description)).length;
  const arIndexable = liveProducts.filter((row) => isArabicIndexable(row.slug, row.description)).length;
  const withStoredFr = liveProducts.filter(
    (row) => shownDescription(row.slug, row.description).trim().length >= MIN_DESCRIPTION_CHARS,
  ).length;

  return NextResponse.json({
    total,
    published,
    approved,
    livePublishedAndApproved: live,
    descriptions: {
      frIndexable,
      arIndexable,
      withStoredFr,
      live: liveProducts.length,
      // The work queue, straight from the database: the products whose page
      // renders no description yet, with their price so the biggest value can
      // be written first.
      noDescription: liveProducts
        .filter((row) => !isIndexable(row.slug, row.description))
        .map((row) => ({ slug: row.slug, priceMinor: row.priceMinor, name: row.name }))
        .sort((a, b) => b.priceMinor - a.priceMinor),
    },
    liveWithoutCategory: liveNoCategory,
    byStatus: byStatus.map((row) => ({ status: row.status, count: row._count._all })),
    byModeration: byModeration.map((row) => ({ moderation: row.moderationStatus, count: row._count._all })),
    liveByMerchant: byMerchant.map((row) => ({ merchantId: row.merchantId, count: row._count._all })),
  });
}
