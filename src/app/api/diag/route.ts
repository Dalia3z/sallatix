import { NextResponse } from "next/server";
import { deploymentKind, isVercelPreview } from "@/lib/env";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

function shape(url: string | undefined) {
  if (!url) return null;
  try {
    const u = new URL(url);
    return { host: u.hostname, database: u.pathname, user: u.username, params: u.search };
  } catch {
    return { malformed: true };
  }
}

export async function GET() {
  if (!isVercelPreview()) return NextResponse.json({ error: "not a preview" }, { status: 404 });
  const out: Record<string, unknown> = {
    kind: deploymentKind(),
    vercelEnv: process.env.VERCEL_ENV ?? null,
    nodeEnv: process.env.NODE_ENV ?? null,
    hasDatabaseUrl: !!process.env.DATABASE_URL,
    hasPreviewDatabaseUrl: !!process.env.PREVIEW_DATABASE_URL,
    preview: shape(process.env.PREVIEW_DATABASE_URL),
    hasPreviewSecret: !!process.env.PREVIEW_SESSION_SECRET,
    hasSessionSecret: !!process.env.SESSION_SECRET,
  };
  try {
    const rows = await prisma.$queryRaw<Array<{ ok: number }>>`SELECT 1 AS ok`;
    out.query = rows;
    out.products = await prisma.product.count();
  } catch (error) {
    out.error = error instanceof Error ? { message: error.message, name: error.name, stack: error.stack?.split("\n").slice(0, 4) } : String(error);
  }
  return NextResponse.json(out, { headers: { "Cache-Control": "no-store" } });
}
