import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { getAuthContext } from "@/lib/auth/authorize";

/**
 * One-off correction of image alt text that still carries an old product name.
 *
 * POST /api/maintenance/image-alt             dry run: reports every row and
 *                                             what it would become
 * POST /api/maintenance/image-alt?apply=1     writes the new alt text
 *
 * SUPER_ADMIN only, checked on the server. It touches `product_images.altText`
 * and nothing else: no product name, price, description or stock is written, and
 * no image is moved or replaced. The alt text is what a screen reader and Google
 * Images receive, so it has to be the product's current name rather than the one
 * it was listed under when the photo was uploaded.
 *
 * The product_image row has one alt string, not one per language: the catalogue
 * holds the Arabic name on the product, and the Arabic page reads it from there.
 * So the value written here is the French name.
 */
export const dynamic = "force-dynamic";

const FIXES: ReadonlyArray<{ slug: string; from: string; to: string }> = [
  {
    slug: "barre-de-traction-avec-bandes-de-resistance",
    from: "Barre de traction avec bandes de résistance",
    to: "Bandes de résistance pour tractions (barre non incluse)",
  },
];

type Row = {
  slug: string;
  imageId: string;
  position: number;
  from: string | null;
  to: string;
  action: "set" | "skip";
};

export async function POST(request: Request) {
  const ctx = await getAuthContext();
  if (!ctx) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }
  if (ctx.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "SUPER_ADMIN only.", role: ctx.role }, { status: 403 });
  }

  const apply = new URL(request.url).searchParams.get("apply") === "1";
  const rows: Row[] = [];

  for (const fix of FIXES) {
    const product = await prisma.product.findUnique({
      where: { slug: fix.slug },
      select: {
        id: true,
        slug: true,
        images: {
          select: { id: true, position: true, altText: true },
          orderBy: { position: "asc" },
        },
      },
    });
    if (!product) {
      return NextResponse.json(
        { error: `Product not found: ${fix.slug}`, mode: apply ? "apply" : "dry-run" },
        { status: 404 },
      );
    }
    for (const image of product.images) {
      const current = image.altText?.trim() ?? null;
      const stale = current === null || current !== fix.to;
      rows.push({
        slug: fix.slug,
        imageId: image.id,
        position: image.position,
        from: current,
        to: fix.to,
        action: stale ? "set" : "skip",
      });
    }
  }

  const toSet = rows.filter((row) => row.action === "set");

  if (apply && toSet.length > 0) {
    for (const row of toSet) {
      await prisma.productImage.update({
        where: { id: row.imageId },
        data: { altText: row.to },
      });
    }
    for (const slug of new Set(toSet.map((row) => row.slug))) {
      revalidatePath(`/products/${slug}`);
      revalidatePath(`/ar/products/${slug}`);
    }
    revalidatePath("/products");
    revalidatePath("/ar/products");
    revalidatePath("/sitemap.xml");
  }

  return NextResponse.json({
    mode: apply ? "apply" : "dry-run",
    rows,
    planned: toSet.length,
    written: apply ? toSet.length : 0,
    skipped: rows.length - toSet.length,
  });
}
