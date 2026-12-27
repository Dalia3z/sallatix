"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getAuthContext } from "@/lib/auth/authorize";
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

  const result = await createCheckout({
    buyerId: ctx?.userId ?? null,
    cartId,
    shipping: { recipientName, phone, email, line1, line2, city },
    idempotencyKey,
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
