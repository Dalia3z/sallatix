import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

/**
 * Temporary, token-guarded one-off: set a product's cover image and drop
 * unwanted gallery images. Removed right after use.
 */

export const dynamic = "force-dynamic";

const TOKEN = "41dd98d110dc480e947df50b1ff477c3c2df3bd2ec9f212b";

export async function POST(request: Request) {
  if (request.headers.get("x-reorder-token") !== TOKEN) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "invalid json" }, { status: 400 }); }
  const data = (typeof body === "object" && body !== null ? body : {}) as {
    productId?: unknown;
    objectKey?: unknown;
    remove?: unknown;
  };
  const productId = typeof data.productId === "string" ? data.productId : "";
  const objectKey = typeof data.objectKey === "string" ? data.objectKey : "";
  const remove = Array.isArray(data.remove) ? data.remove.filter((k): k is string => typeof k === "string") : [];
  if (!productId) return NextResponse.json({ error: "productId required" }, { status: 400 });

  const images = await prisma.productImage.findMany({ where: { productId }, orderBy: { position: "asc" } });
  if (images.length === 0) return NextResponse.json({ error: "no images" }, { status: 404 });

  const doomed = images.filter((i) => remove.includes(i.objectKey) && i.objectKey !== objectKey);
  if (doomed.length > 0 && doomed.length >= images.length) {
    return NextResponse.json({ error: "refusing to delete every image" }, { status: 400 });
  }
  for (const image of doomed) {
    await prisma.productImage.delete({ where: { id: image.id } });
  }

  const remaining = images.filter((i) => !doomed.some((d) => d.id === i.id));
  const target = objectKey ? remaining.find((i) => i.objectKey === objectKey) : remaining[0];
  if (!target) {
    return NextResponse.json({ error: "image not found on product", count: remaining.length }, { status: 404 });
  }

  const ordered = [target, ...remaining.filter((i) => i.id !== target.id)];
  for (const [index, image] of ordered.entries()) {
    await prisma.productImage.update({ where: { id: image.id }, data: { position: index, isPrimary: index === 0 } });
  }
  return NextResponse.json({ ok: true, removed: doomed.length, order: ordered.map((i) => i.objectKey) });
}
