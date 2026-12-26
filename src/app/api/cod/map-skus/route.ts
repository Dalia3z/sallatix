import { NextResponse } from "next/server";
import { mapCatalogueToCod } from "@/lib/cod/mapping";

/**
 * One-off catalogue mapping, run once and then deleted.
 *
 * Dry run by default: it reads both catalogues and reports what it would write.
 * `?apply=1` writes the matches. Guarded by the same secret as the status poll
 * so it cannot be triggered by a stranger, and it never overwrites a codSku that
 * is already set.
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
  const apply = params.get("apply") === "1";
  // ?apply=1&only=sku writes only what the product's own COD SKU proves, and
  // leaves every name match alone.
  const only = params.get("only") === "sku" ? "sku" : "all";
  try {
    const report = await mapCatalogueToCod({ apply, only });
    return NextResponse.json(report);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "mapping failed" },
      { status: 500 },
    );
  }
}
