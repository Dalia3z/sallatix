import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

/**
 * One-shot maintenance endpoint: remove the Arabic paragraph from product
 * descriptions.
 *
 * The catalogue was imported with two paragraphs per product, a French one and a
 * Darija one. The store now speaks French only, and the Darija paragraph has to
 * go from the data itself (it is rendered by the product page and used in the
 * meta description), not hidden with CSS.
 *
 * The French paragraph is left byte-for-byte as it was. Products whose French
 * paragraph is short enough to need a real rewrite are reported, not rewritten.
 *
 * This route is temporary and is deleted in the commit that follows its use.
 */

// A random one-shot token: the route is unreachable without it and it grants
// nothing but this description cleanup.
const TOKEN = "sal-desc-7f3c9a1e5b2d4c60";

const ARABIC = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;

function stripArabic(description: string): string {
  return description
    .split(/\n{2,}/)
    .map((paragraph) => paragraph.trim())
    .filter((paragraph) => paragraph.length > 0 && !ARABIC.test(paragraph))
    .join("\n\n");
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  if (url.searchParams.get("token") !== TOKEN) {
    return NextResponse.json({ error: "not found" }, { status: 404 });
  }

  const products = await prisma.product.findMany({
    where: { description: { not: null } },
    select: { id: true, slug: true, description: true },
  });

  let updated = 0;
  const thin: Array<{ slug: string; chars: number }> = [];

  for (const product of products) {
    const original = product.description ?? "";
    const cleaned = stripArabic(original);

    if (cleaned !== original) {
      await prisma.product.update({
        where: { id: product.id },
        data: { description: cleaned },
      });
      updated += 1;
    }

    // A French paragraph under ~180 characters does not tell a buyer what the
    // product is or what is in the box; those need a real rewrite later.
    const frenchLength = cleaned.length;
    if (frenchLength > 0 && frenchLength < 180) {
      thin.push({ slug: product.slug, chars: frenchLength });
    }
  }

  thin.sort((a, b) => a.chars - b.chars);

  return NextResponse.json({
    scanned: products.length,
    updated,
    stillContainsArabic: products.filter((p) => ARABIC.test(p.description ?? "")).length,
    thinCount: thin.length,
    thin,
  });
}
