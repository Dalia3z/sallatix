"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { orderLinkPath } from "@/lib/order-link";
import {
  checkOrderLookup,
  normalizeReference,
  orderMatchesEmail,
  recordOrderLookupFailure,
} from "@/lib/order-lookup";
import { getT } from "@/lib/i18n";
import { requestLocale } from "@/lib/i18n/request";

interface LookupState {
  error?: string;
}

async function getClientIp(): Promise<string> {
  const h = await headers();
  const forwarded = h.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return h.get("x-real-ip") ?? "unknown";
}

/**
 * Reference plus e-mail in, the buyer's order page out.
 *
 * Every way of being wrong - a reference that does not exist, an e-mail that
 * belongs to someone else, a reference typed wrong - returns the same message
 * (t.order.lookupNotFound), and all of them count against the attempt limits.
 * Success mints a link for the order, so the buyer lands on the same page the
 * e-mail sends them to and sees nothing more.
 */
export async function lookupOrderAction(
  _prev: LookupState,
  formData: FormData,
): Promise<LookupState> {
  const t = getT(await requestLocale());
  const reference = normalizeReference(String(formData.get("reference") ?? ""));
  const email = String(formData.get("email") ?? "").trim();

  if (!reference || !email) return { error: t.order.lookupMissing };

  const ip = await getClientIp();
  const verdict = checkOrderLookup(reference, ip);
  if (!verdict.allowed) {
  const t = getT(await requestLocale());
    const minutes = Math.max(1, Math.ceil((verdict.retryAfterSeconds ?? 60) / 60));
    return { error: t.order.lookupTooMany(minutes) };
  }

  const order = await prisma.order.findUnique({
    where: { reference },
    select: {
      id: true,
      groupId: true,
      contactEmail: true,
      buyer: { select: { email: true } },
    },
  });

  // Checked even when the reference is unknown, so both misses do the same work.
  const matched = orderMatchesEmail(order, email);
  if (!order || !matched) {
    recordOrderLookupFailure(reference, ip);
    return { error: t.order.lookupNotFound };
  }

  const link = orderLinkPath(
    order.groupId ? { kind: "group", id: order.groupId } : { kind: "order", id: order.id },
  );
  redirect(link ?? "/account/orders");
}
