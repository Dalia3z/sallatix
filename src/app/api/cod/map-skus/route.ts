import { NextResponse } from "next/server";
import { applyCodSkuMappings } from "@/lib/cod/mapping";

/**
 * One-off catalogue mapping. Guarded, idempotent, and safe to run twice.
 *
 *   ?only=sku   the products whose own sku field is in COD's seller catalogue
 *   ?only=list  the COD_SKU_MAP list the publishing agent produced
 *   (default)   both
 *   &apply=1    actually write; without it the call only reports what it would do
 *
 * Nothing is written for a product that already has a COD SKU, and a COD SKU
 * claimed by two products is reported instead of half-written.
 */
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET(request: Request) {
  const secret = process.env.COD_CRON_SECRET;
  if (!secret) return NextResponse.json({ error: "COD_CRON_SECRET is not configured." }, { status: 503 });
  if (request.headers.get("x-cod-cron-secret") !== secret) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const params = new URL(request.url).searchParams;
  const only = params.get("only");
  const includeSkuPass = only === null || only === "sku" || only === "all";
  const includeList = only === null || only === "list" || only === "all";
  const apply = params.get("apply") === "1";

  try {
    const report = await applyCodSkuMappings({ includeSkuPass, includeList, dryRun: !apply });
    return NextResponse.json(report);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "mapping failed" },
      { status: 500 },
    );
  }
}
