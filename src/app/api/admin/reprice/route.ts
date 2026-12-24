import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

/**
 * Temporary, token-guarded price update endpoint.
 *
 * Used once to set market-checked prices across the catalogue, then removed.
 * Accepts POST { updates: [{ id, priceMinor }] } with the x-reprice-token header.
 */

export const dynamic = "force-dynamic";

const REPRICE_TOKEN = "a900fe61d738c7841a06be50c59c866e38a307e2a3d45a78";

type UpdateResult = { id: string; ok: boolean; priceMinor?: number; error?: string };

export async function POST(request: Request) {
  if (request.headers.get("x-reprice-token") !== REPRICE_TOKEN) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid json" }, { status: 400 });
  }

  const updates =
    typeof body === "object" && body !== null && Array.isArray((body as { updates?: unknown }).updates)
      ? ((body as { updates: unknown[] }).updates)
      : null;

  if (!updates) {
    return NextResponse.json({ error: "updates array required" }, { status: 400 });
  }

  const results: UpdateResult[] = [];

  for (const raw of updates) {
    const item = (typeof raw === "object" && raw !== null ? raw : {}) as { id?: unknown; priceMinor?: unknown };
    const id = typeof item.id === "string" ? item.id : "";
    const priceMinor = typeof item.priceMinor === "number" ? Math.round(item.priceMinor) : NaN;

    if (!id || !Number.isFinite(priceMinor) || priceMinor < 1000 || priceMinor > 1000000) {
      results.push({ id, ok: false, error: "invalid input" });
      continue;
    }

    try {
      const updated = await prisma.product.update({ where: { id }, data: { priceMinor } });
      results.push({ id, ok: true, priceMinor: updated.priceMinor });
    } catch {
      results.push({ id, ok: false, error: "update failed" });
    }
  }

  return NextResponse.json({
    requested: updates.length,
    updated: results.filter((r) => r.ok).length,
    results,
  });
}
