"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getAuthContext } from "@/lib/auth/authorize";
import { createCheckout } from "./checkout-service";

interface CheckoutState {
  error?: string;
}

/** Server Action wrapper around the testable `createCheckout` service. */
export async function createCheckoutAction(
  _prev: CheckoutState,
  formData: FormData,
): Promise<CheckoutState> {
  const ctx = await getAuthContext();
  if (!ctx) redirect("/register?role=buyer&next=/checkout");

  const idempotencyKey =
    String(formData.get("idempotencyKey") ?? "").trim() || undefined;
  const recipientName = String(formData.get("recipientName") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim();
  const line1 = String(formData.get("line1") ?? "").trim();
  const line2 = String(formData.get("line2") ?? "").trim() || undefined;
  const city = String(formData.get("city") ?? "").trim();

  if (!recipientName || !phone || !line1 || !city) {
    return {
      error:
        "Please complete the required shipping information (name, phone, address, city).",
    };
  }

  const result = await createCheckout(
    ctx.userId,
    { recipientName, phone, line1, line2, city },
    idempotencyKey,
  );

  if (!result.ok) return { error: result.error };

  revalidatePath("/cart");
  revalidatePath("/account/orders");
  revalidatePath("/", "layout");
  redirect(`/checkout/success/${result.groupId}`);
}
