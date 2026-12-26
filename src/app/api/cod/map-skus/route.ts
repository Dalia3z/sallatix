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
  const apply = new URL(request.url).searchParams.get("apply") === "1";
  try {
    const report = await mapCatalogueToCod({ apply });
    return NextResponse.json(report);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "mapping failed" },
      { status: 500 },
    );
  }
}
