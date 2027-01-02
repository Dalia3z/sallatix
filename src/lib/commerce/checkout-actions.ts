"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  ATTRIBUTION_COOKIE,
  decodeAttribution,
  readGaClientId,
} from "@/lib/attribution";
import { getAuthContext } from "@/lib/auth/authorize";
import {
  consumeRateLimit,
  RATE_LIMITS,
  retryMinutes,
  type RateLimitResult,
} from "@/lib/auth/rate-limit";
import { requestIp } from "@/lib/request-ip";
import { getT } from "@/lib/i18n";
import { requestLocale } from "@/lib/i18n/request";
import { resolveCartIdReadOnly } from "@/lib/cart/cart-service";
import { sendOrderConfirmationForGroup } from "@/lib/email/order-confirmation";
import { notifySellerOfNewOrder } from "@/lib/notifications/new-order";
import { orderLinkPath } from "@/lib/order-link";
import { createCheckout } from "./checkout-service";

interface CheckoutState {
  error?: string;
}

/**
 * Server Action wrapper around the testable `createCheckout` service.
 *
 * An account is optional: a visitor with a guest cart can order with just an
 * address and an email. A guest gets a signed order link instead of an order
 * history, because there is no account to sign in to.
 */
export async function createCheckoutAction(
  _prev: CheckoutState,
  formData: FormData,
): Promise<CheckoutState> {
  const locale = await requestLocale();
  const t = getT(locale);
  const ctx = await getAuthContext();

  const cartId = await resolveCartIdReadOnly();
  if (!cartId) return { error: t.checkout.errorCartEmpty };

  const idempotencyKey =
    String(formData.get("idempotencyKey") ?? "").trim() || undefined;
  const recipientName = String(formData.get("recipientName") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const line1 = String(formData.get("line1") ?? "").trim();
  const line2 = String(formData.get("line2") ?? "").trim() || undefined;
  const city = String(formData.get("city") ?? "").trim();

  if (!recipientName || !phone || !line1 || !city) {
    return {
      error:
        "Please complete the required shipping information (name, phone, address, city).",
    };
  }
  if (!email || !email.includes("@")) {
    return { error: t.checkout.errorEmail };
  }

  // Placing an order is the one public action that writes to the catalogue's
  // stock and reaches the seller's phone, so it is limited too — but generously,
  // and on four keys at once. One buyer placing one order is nowhere near any of
  // them; a script posting hundreds is stopped by the per-phone and per-e-mail
  // counters even when it rotates addresses, and by the per-address counter even
  // when it rotates both.
  const ip = await requestIp();
  const phoneKey = phone.replace(/\D/g, "");
  const [byIp, byUser, byEmail, byPhone] = await Promise.all([
    consumeRateLimit(`order:ip:${ip}`, RATE_LIMITS.orderPerIp),
    ctx
      ? consumeRateLimit(`order:user:${ctx.userId}`, RATE_LIMITS.orderPerUser)
      : Promise.resolve(null),
    consumeRateLimit(`order:email:${email}`, RATE_LIMITS.orderPerEmail),
    consumeRateLimit(`order:phone:${phoneKey || "unknown"}`, RATE_LIMITS.orderPerPhone),
  ]);
  const blocked = [byIp, byUser, byEmail, byPhone].find(
    (result): result is RateLimitResult => !!result && !result.allowed,
  );
  if (blocked) return { error: t.checkout.errorRateLimited(retryMinutes(blocked)) };

  // Where this buyer came from. The first-touch cookie was written by the
  // middleware on the visit's first page view; it is read here, on the server,
  // so the order records the source whether or not the buyer has an account.
  const store = await cookies();
  const attribution = decodeAttribution(store.get(ATTRIBUTION_COOKIE)?.value);
  const clientId = readGaClientId(store.get("_ga")?.value);

  const result = await createCheckout({
    buyerId: ctx?.userId ?? null,
    cartId,
    shipping: { recipientName, phone, email, line1, line2, city },
    idempotencyKey,
    attribution,
    clientId,
  });

  if (!result.ok) return { error: result.error };

  // The buyer's only record of a COD order. Awaiting it keeps the send inside
  // the request; the helper swallows failures so mail can never fail the order.
  await sendOrderConfirmationForGroup(result.groupId);

  // The order has to reach the seller. Both the in-app record and the email
  // attempt are written before the redirect, and a failed send is recorded on
  // the order instead of vanishing into the server log.
  await notifySellerOfNewOrder(result.groupId);

  revalidatePath("/cart");
  revalidatePath("/account/orders");
  revalidatePath("/", "layout");

  // Every buyer lands on the confirmation the link token carries, signed in or
  // not. A guest has no session to read their order back from, so sending them
  // to an account page would lose them the order they just placed.
  const link = orderLinkPath({ kind: "group", id: result.groupId });
  const successPath = `/checkout/success/${result.groupId}`;
  redirect(
    link
      ? `${link}?confirmation=1`
      : locale === "ar"
        ? `/ar${successPath}`
        : successPath,
  );
}
