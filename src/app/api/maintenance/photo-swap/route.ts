import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { parseImageSize, type ImageSize } from "@/lib/seo/image-size";
import { isR2Configured, putObjectToR2 } from "@/lib/storage/r2";

/**
 * Temporary maintenance endpoint used once to replace soft product photos.
 * Removed from the codebase as soon as the swaps are done.
 */

const SWAP_KEY = "7f85ef7485636a82da27819ff64f0a9dd2f4bead832d3ba0";
const MAX_BYTES = 12 * 1024 * 1024;

const EXT_BY_TYPE: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
  "image/gif": "gif",
};

async function fetchImage(url: string): Promise<{ bytes: Uint8Array; type: string } | null> {
  try {
    const response = await fetch(url, {
      headers: { "User-Agent": "Mozilla/5.0 (compatible; SallatixImageAudit/1.0)" },
      signal: AbortSignal.timeout(20000),
      cache: "no-store",
    });
    if (!response.ok) return null;
    const type = (response.headers.get("content-type") ?? "").split(";")[0]!.trim().toLowerCase();
    if (!EXT_BY_TYPE[type]) return null;
    const bytes = new Uint8Array(await response.arrayBuffer());
    if (bytes.byteLength === 0 || bytes.byteLength > MAX_BYTES) return null;
    return { bytes, type };
  } catch {
    return null;
  }
}

function longEdge(size: ImageSize | null): number {
  return size ? Math.max(size.width, size.height) : 0;
}

export async function POST(request: Request): Promise<NextResponse> {
  const url = new URL(request.url);
  const providedKey = request.headers.get("x-swap-key") ?? url.searchParams.get("key");
  if (providedKey !== SWAP_KEY) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }
  if (!isR2Configured()) {
    return NextResponse.json({ error: "Storage is not configured." }, { status: 503 });
  }

  const body = (await request.json().catch(() => null)) as
    | { slug?: string; imageUrl?: string; imageBase64?: string; contentType?: string; force?: boolean; mode?: string }
    | null;
  const slug = String(body?.slug ?? "").trim();
  const imageUrl = String(body?.imageUrl ?? "").trim();
  const imageBase64 = String(body?.imageBase64 ?? "").trim();
  if (!slug || (!/^https:\/\//i.test(imageUrl) && !imageBase64)) {
    return NextResponse.json(
      { error: "slug and either an https imageUrl or imageBase64 are required." },
      { status: 400 },
    );
  }

  const product = await prisma.product.findFirst({
    where: { slug },
    select: {
      id: true,
      name: true,
      slug: true,
      merchantId: true,
      images: {
        select: { id: true, objectKey: true, position: true, isPrimary: true },
        orderBy: { position: "asc" },
      },
    },
  });
  if (!product) return NextResponse.json({ error: "Product not found." }, { status: 404 });

  const cover = product.images.find((image) => image.isPrimary) ?? product.images[0] ?? null;

  const incoming = imageBase64
    ? (() => {
        const type = String(body?.contentType ?? "image/jpeg").split(";")[0]!.trim().toLowerCase();
        if (!EXT_BY_TYPE[type]) return null;
        const bytes = new Uint8Array(Buffer.from(imageBase64, "base64"));
        if (bytes.byteLength === 0 || bytes.byteLength > MAX_BYTES) return null;
        return { bytes, type };
      })()
    : await fetchImage(imageUrl);
  if (!incoming) return NextResponse.json({ error: "Could not download the new image." }, { status: 502 });
  const incomingSize = parseImageSize(incoming.bytes);
  if (!incomingSize) return NextResponse.json({ error: "Could not read the new image's size." }, { status: 422 });

  let currentSize: ImageSize | null = null;
  if (cover && /^https?:\/\//i.test(cover.objectKey)) {
    const current = await fetchImage(cover.objectKey);
    if (current) currentSize = parseImageSize(current.bytes);
  }

  // Never downgrade a photo by accident: the replacement has to be bigger than
  // what it replaces, unless the caller is deliberately swapping a marketing
  // graphic for a clean product shot.
  const force = body?.force === true;
  const mode = String(body?.mode ?? "cover");
  if (mode !== "add" && !force && currentSize && longEdge(incomingSize) <= longEdge(currentSize)) {
    return NextResponse.json(
      {
        error: "Replacement is not sharper than the current photo.",
        current: currentSize,
        incoming: incomingSize,
      },
      { status: 409 },
    );
  }

  const key = `products/${product.merchantId}/${randomUUID()}.${EXT_BY_TYPE[incoming.type]}`;
  const stored = await putObjectToR2({ key, body: incoming.bytes, contentType: incoming.type });

  if (mode === "add") {
    const nextPosition = product.images.reduce((max, image) => Math.max(max, image.position), 0) + 1;
    await prisma.productImage.create({
      data: {
        productId: product.id,
        objectKey: stored.url,
        altText: product.name,
        position: nextPosition,
        isPrimary: false,
      },
    });
    revalidatePath(`/products/${product.slug}`);
    revalidatePath("/products");
    return NextResponse.json({ ok: true, mode, slug: product.slug, newUrl: stored.url, newSize: incomingSize, position: nextPosition });
  }

  await prisma.$transaction(async (tx) => {
    if (cover) await tx.productImage.delete({ where: { id: cover.id } });
    await tx.productImage.create({
      data: {
        productId: product.id,
        objectKey: stored.url,
        altText: product.name,
        position: cover?.position ?? 0,
        isPrimary: true,
      },
    });
  });

  revalidatePath(`/products/${product.slug}`);
  revalidatePath("/products");
  revalidatePath("/");

  return NextResponse.json({
    ok: true,
    slug: product.slug,
    previousKey: cover?.objectKey ?? null,
    previousSize: currentSize,
    newUrl: stored.url,
    newSize: incomingSize,
  });
}
