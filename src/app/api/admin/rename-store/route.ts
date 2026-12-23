import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { writeAuditLog } from "@/lib/auth/audit";

/**
 * ONE-SHOT STORE REPAIR. Renames the store to Sallatix and, when an ownerEmail
 * is supplied, moves ownership to that account so its dashboard opens.
 *
 * It exists because the live store's owner is an integration-test fixture that
 * nobody can sign in as, and the deployment holds the only database URL.
 *
 * DISPOSABLE: guarded by one hardcoded token, meant to be called once and then
 * deleted from the codebase. POST only. Header: x-bootstrap-token, compared in
 * constant time. The slug is never touched, so no store or product URL changes.
 */

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const MERCHANT_ID = "cmwi2vvv600032hhwxcrdc4kw";
const TARGET_NAME = "Sallatix";
const REPAIR_TOKEN = "9add888bf4f71768a1c1081f2be99d388a1199672a0797e88b0fb2a59cacefab";

function tokenMatches(provided: string): boolean {
  const given = Buffer.from(provided, "utf8");
  const expected = Buffer.from(REPAIR_TOKEN, "utf8");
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
    // No body is the rename-only case.
  }

  const before = await prisma.merchant.findUnique({
    where: { id: MERCHANT_ID },
    select: { id: true, name: true, slug: true, ownerId: true, status: true },
  });
  if (!before) {
    return NextResponse.json(
      { ok: false, error: `no merchant ${MERCHANT_ID}`, merchantId: MERCHANT_ID },
      { status: 404 },
    );
  }

  let newOwnerId = before.ownerId;
  let roleBefore: string | null = null;
  let roleAfter: string | null = null;

  if (ownerEmail) {
    const user = await prisma.user.findUnique({
      where: { email: ownerEmail },
      select: {
        id: true,
        email: true,
        role: true,
        status: true,
        merchant: { select: { id: true } },
      },
    });
    if (!user) {
      return NextResponse.json(
        { ok: false, error: `no account with email ${ownerEmail}`, before },
        { status: 404 },
      );
    }
    if (user.merchant && user.merchant.id !== MERCHANT_ID) {
      return NextResponse.json(
        {
          ok: false,
          error: "that account already owns a different store",
          ownerMerchantId: user.merchant.id,
          before,
        },
        { status: 409 },
      );
    }
    newOwnerId = user.id;
    roleBefore = user.role;
    // A buyer becomes the seller of the store it now owns. Any other role is
    // left alone: taking a store over must not demote an admin.
    roleAfter = user.role === "BUYER" ? "SELLER" : user.role;
  }

  await prisma.merchant.update({
    where: { id: MERCHANT_ID },
    data: { name: TARGET_NAME, ownerId: newOwnerId },
  });

  if (ownerEmail && newOwnerId !== before.ownerId) {
    await prisma.user.update({
      where: { id: newOwnerId },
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
    action: "MERCHANT_RENAMED_BY_REPAIR_ROUTE",
    entityType: "Merchant",
    entityId: MERCHANT_ID,
    metadata: { before, after, ownerEmail, roleBefore, roleAfter },
  });

  return NextResponse.json({
    ok: true,
    merchantId: MERCHANT_ID,
    before,
    after,
    renamed: before.name !== after?.name,
    ownerMoved: before.ownerId !== after?.ownerId,
    ownerEmail,
    roleBefore,
    roleAfter,
  });
}
