import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { writeAuditLog } from "@/lib/auth/audit";

/**
 * ONE-SHOT OWNERSHIP MOVE. Gives the store to the account named by ownerEmail.
 *
 * The live store's merchant is owned by an integration-test fixture that nobody
 * can sign in as, and the deployment holds the only database URL, so the repair
 * runs inside it. It moves ownership only: the name and the slug are never
 * written.
 *
 * DISPOSABLE: guarded by one hardcoded token, meant to be called once and then
 * deleted from the codebase. POST only. Header: x-bootstrap-token, compared in
 * constant time.
 */

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const MERCHANT_ID = "cmwi2vvv600032hhwxcrdc4kw";
const TRANSFER_TOKEN = "098e64944b9032632d363cb32d77569abbe5eb1f6ee503e5e73ed8d91a64e6e4";

function tokenMatches(provided: string): boolean {
  const given = Buffer.from(provided, "utf8");
  const expected = Buffer.from(TRANSFER_TOKEN, "utf8");
  if (given.length !== expected.length) return false;
  return timingSafeEqual(given, expected);
}

export async function GET() {
  return NextResponse.json({ error: "POST only" }, { status: 405 });
}

export async function POST(request: Request) {
  if (!tokenMatches(request.headers.get("x-bootstrap-token") ?? "")) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  let ownerEmail: string | null = null;
  try {
    const body = (await request.clone().json()) as { ownerEmail?: unknown };
    if (typeof body?.ownerEmail === "string" && body.ownerEmail.includes("@")) {
      ownerEmail = body.ownerEmail.trim().toLowerCase();
    }
  } catch {
    // Falls through to the missing-email answer below.
  }

  const accountCount = await prisma.user.count();

  if (!ownerEmail) {
    return NextResponse.json(
      {
        ok: false,
        error: "ownerEmail is required on this route: it only moves ownership",
        accountCount,
      },
      { status: 400 },
    );
  }

  const before = await prisma.merchant.findUnique({
    where: { id: MERCHANT_ID },
    select: { id: true, name: true, slug: true, ownerId: true, status: true },
  });
  if (!before) {
    return NextResponse.json(
      { ok: false, error: `no merchant ${MERCHANT_ID}`, accountCount },
      { status: 404 },
    );
  }

  const user = await prisma.user.findUnique({
    where: { email: ownerEmail },
    select: {
      id: true,
      email: true,
      role: true,
      status: true,
      merchant: { select: { id: true, slug: true } },
    },
  });

  if (!user) {
    // Says so plainly instead of failing silently, and reports how many
    // accounts exist so the caller knows whether the person has registered.
    return NextResponse.json(
      {
        ok: false,
        error: "no account with that email",
        ownerEmail,
        accountCount,
        merchant: before,
      },
      { status: 404 },
    );
  }

  if (user.merchant && user.merchant.id !== MERCHANT_ID) {
    return NextResponse.json(
      {
        ok: false,
        error: "that account already owns a different store",
        ownerEmail,
        accountCount,
        ownerMerchantId: user.merchant.id,
        ownerMerchantSlug: user.merchant.slug,
        merchant: before,
      },
      { status: 409 },
    );
  }

  const roleBefore = user.role;
  // A buyer becomes the seller of the store it now owns. Any other role keeps
  // its role: taking a store over must not demote an admin.
  const roleAfter = user.role === "BUYER" ? "SELLER" : user.role;
  const ownerMoved = before.ownerId !== user.id;

  if (ownerMoved) {
    await prisma.merchant.update({
      where: { id: MERCHANT_ID },
      data: { ownerId: user.id },
    });
  }
  if (roleAfter !== roleBefore || user.status !== "ACTIVE") {
    await prisma.user.update({
      where: { id: user.id },
      data: {
        ...(roleAfter === "SELLER" ? { role: "SELLER" as const } : {}),
        status: "ACTIVE",
      },
    });
  }

  const after = await prisma.merchant.findUnique({
    where: { id: MERCHANT_ID },
    select: { id: true, name: true, slug: true, ownerId: true, status: true },
  });

  await writeAuditLog({
    actorId: null,
    action: "MERCHANT_OWNER_MOVED_BY_REPAIR_ROUTE",
    entityType: "Merchant",
    entityId: MERCHANT_ID,
    metadata: { before, after, ownerEmail, roleBefore, roleAfter },
  });

  return NextResponse.json({
    ok: true,
    merchantId: MERCHANT_ID,
    merchant: after,
    ownerEmail,
    ownerId: user.id,
    ownerMoved,
    beforeOwnerId: before.ownerId,
    afterOwnerId: after?.ownerId ?? null,
    roleBefore,
    roleAfter,
    accountCount,
  });
}
