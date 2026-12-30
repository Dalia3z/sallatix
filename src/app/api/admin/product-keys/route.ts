import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getAuthContext } from "@/lib/auth/authorize";

/**
 * Temporary, read-only: the identity of every product, so the Arabic name and
 * description tables can be re-keyed from the slug onto something a re-created
 * product keeps. Deleted in the same session that reads it.
 *
 * GET /api/admin/product-keys   SUPER_ADMIN only, writes nothing
 */
export const dynamic = "force-dynamic";

export async function GET() {
  const ctx = await getAuthContext();
  if (!ctx) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }
  if (ctx.role !== "SUPER_ADMIN") {
    return NextResponse.json({ error: "SUPER_ADMIN only.", role: ctx.role }, { status: 403 });
  }

  const products = await prisma.product.findMany({
    select: {
      id: true,
      slug: true,
      name: true,
      codSku: true,
      herodropSku: true,
      status: true,
      moderationStatus: true,
      createdAt: true,
    },
    orderBy: { createdAt: "asc" },
  });

  return NextResponse.json({ count: products.length, products });
}
