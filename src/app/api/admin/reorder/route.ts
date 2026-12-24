import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

/**
 * Temporary, token-guarded one-off: make a given product image the cover.
 * Removed right after use.
 */

export const dynamic = "force-dynamic";

const TOKEN = "41dd98d110dc480e947df50b1ff477c3c2df3bd2ec9f212b";

export async function POST(request: Request) {
  if (request.headers.get("x-reorder-token") !== TOKEN) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "invalid json" }, { status: 400 }); }
  const data = (typeof body === "object" && body !== null ? body : {}) as { productId?: unknown; objectKey?: unknown };
  const productId = typeof data.productId === "string" ? data.productId : "";
  const objectKey = typeof data.objectKey === "string" ? data.objectKey : "";
  if (!productId || !objectKey) return NextResponse.json({ error: "productId and objectKey required" }, { status: 400 });

  const images = await prisma.productImage.findMany({ where: { productId }, orderBy: { position: "asc" } });
  const target = images.find((i) => i.objectKey === objectKey);
  if (!target) return NextResponse.json({ error: "image not found on product", count: images.length }, { status: 404 });

  const ordered = [target, ...images.filter((i) => i.id !== target.id)];
  for (const [index, image] of ordered.entries()) {
    await prisma.productImage.update({ where: { id: image.id }, data: { position: index, isPrimary: index === 0 } });
  }
  return NextResponse.json({ ok: true, order: ordered.map((i) => i.objectKey) });
}
