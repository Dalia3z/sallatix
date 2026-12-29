import { readFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { getAuthContext } from "@/lib/auth/authorize";
import { isR2Configured, putObjectToR2 } from "@/lib/storage/r2";
import { STUDIO_IMAGES } from "@/lib/admin/studio-images";

/**
 * One-off application of the studio photo set.
 *
 * POST /api/maintenance/studio-images            dry run: reports the current
 *                                                 images and what would change
 * POST /api/maintenance/studio-images?apply=1    uploads the files to R2 and
 *                                                 replaces each product's set
 *
 * SUPER_ADMIN only, checked on the server. It touches `product_images` and
 * nothing else: no price, name, description, stock or status is written. The
 * old rows are reported in the response before they are replaced, and the old
 * R2 objects are left in place, so a revert is a data change rather than a
 * re-upload.
 *
 * The files are committed under `catalog/studio/` and read from the deployment
 * (see outputFileTracingIncludes in next.config.ts). They are removed from the
 * repository once the set is live: the objects live in R2 from then on.
 */
export const dynamic = "force-dynamic";

const STUDIO_DIR = path.join(process.cwd(), "catalog", "studio");

type Row = {
  slug: string;
  action: "replace" | "skip";
  images: number;
  result: string;
  previous?: Array<{ objectKey: string; position: number; isPrimary: boolean; altText: string | null }>;
  written?: string[];
};

export async function POST(request: Request) {
  const ctx = await getAuthContext();
  if (!ctx) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }
  if (ctx.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "SUPER_ADMIN only.", role: ctx.role }, { status: 403 });
  }
  if (!isR2Configured()) {
    return NextResponse.json({ error: "Storage is not configured." }, { status: 503 });
  }

  const apply = new URL(request.url).searchParams.get("apply") === "1";
  const slugs = STUDIO_IMAGES.map((entry) => entry.slug);
  const products = await prisma.product.findMany({
    where: { slug: { in: slugs } },
    select: {
      id: true,
      slug: true,
      name: true,
      merchantId: true,
      images: {
        select: { objectKey: true, altText: true, position: true, isPrimary: true },
        orderBy: { position: "asc" },
      },
    },
  });
  const bySlug = new Map<string, typeof products>();
  for (const product of products) {
    const list = bySlug.get(product.slug) ?? [];
    list.push(product);
    bySlug.set(product.slug, list);
  }

  const rows: Row[] = [];
  let written = 0;

  for (const entry of STUDIO_IMAGES) {
    const matches = bySlug.get(entry.slug) ?? [];
    if (matches.length === 0) {
      rows.push({ slug: entry.slug, action: "skip", images: 0, result: "no product with that slug" });
      continue;
    }

    const previous = matches.flatMap((product) =>
      product.images.map((image) => ({
        objectKey: image.objectKey,
        position: image.position,
        isPrimary: image.isPrimary,
        altText: image.altText,
      })),
    );

    if (!apply) {
      rows.push({
        slug: entry.slug,
        action: "replace",
        images: entry.files.length,
        result: `would replace ${previous.length} image(s) on ${matches.length} product(s) with ${entry.files.length}`,
        previous,
      });
      continue;
    }

    const merchantId = matches[0]?.merchantId;
    if (!merchantId) {
      rows.push({ slug: entry.slug, action: "skip", images: 0, result: "no merchant on that product", previous });
      continue;
    }

    const urls: string[] = [];
    let failure: string | null = null;
    for (const file of entry.files) {
      try {
        const body = new Uint8Array(await readFile(path.join(STUDIO_DIR, file)));
        const uploaded = await putObjectToR2({
          key: `products/${merchantId}/studio/${file}`,
          body,
          contentType: "image/png",
        });
        urls.push(uploaded.url);
      } catch (err) {
        failure = `${file}: ${err instanceof Error ? err.message : String(err)}`;
        break;
      }
    }

    if (failure) {
      rows.push({
        slug: entry.slug,
        action: "skip",
        images: 0,
        result: `upload failed, nothing written (${failure})`,
        previous,
      });
      continue;
    }

    const counts: string[] = [];
    for (const product of matches) {
      await prisma.$transaction([
        prisma.productImage.deleteMany({ where: { productId: product.id } }),
        prisma.productImage.createMany({
          data: urls.map((url, index) => ({
            productId: product.id,
            objectKey: url,
            altText: index === 0 ? product.name : `${product.name} (${index + 1})`,
            position: index,
            isPrimary: index === 0,
          })),
        }),
      ]);
      const after = await prisma.productImage.count({ where: { productId: product.id } });
      counts.push(`${after}/${urls.length}`);
      written += 1;
    }

    rows.push({
      slug: entry.slug,
      action: "replace",
      images: urls.length,
      result: `written (${counts.join(", ")})`,
      previous,
      written: urls,
    });
  }

  if (apply && written > 0) {
    revalidatePath("/");
    revalidatePath("/products");
    revalidatePath("/ar");
    revalidatePath("/ar/products");
    for (const entry of STUDIO_IMAGES) {
      revalidatePath(`/products/${entry.slug}`);
      revalidatePath(`/ar/products/${entry.slug}`);
    }
  }

  return NextResponse.json({
    mode: apply ? "apply" : "dry-run",
    planned: STUDIO_IMAGES.length,
    written,
    rows,
  });
}
