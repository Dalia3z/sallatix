import { retryHerodropPushFormAction } from "@/lib/commerce/order-actions";

/**
 * What the seller sees about the HeroDrop side of an order.
 *
 * Same shape as the COD panel next to it: a failure has to be visible here,
 * because HeroDrop refusing an order is not something the seller should find out
 * days later in another dashboard.
 *
 * The difference from COD is deliberate and is said out loud in the panel: they
 * do not send a status back. Their order state lives in their own dashboard and
 * in their Telegram alerts, so this panel shows what we sent and their order
 * number, and never pretends to know more.
 */
export function HerodropDeliveryPanel({
  orderId,
  status,
  herodrop,
}: {
  orderId: string;
  status: string;
  herodrop: {
    state: "PENDING" | "PUSHED" | "FAILED";
    orderNumber: string | null;
    lastError: string | null;
  } | null;
}) {
  const pendingConfirmation = status === "PENDING_CONFIRMATION";
  // A cancellation in the store is not a cancellation at HeroDrop: nothing is
  // sent back to them, so the order stays live in their dashboard until the
  // seller cancels it there. A panel that still says "Sent" in green would let
  // them believe a cancelled order is dead, and a courier could be dispatched.
  const cancelledHere = status === "CANCELLED";
  const cancellationPending = status === "CANCELLATION_REQUESTED";

  let tone = "border-brand-100 bg-surface text-brand-900/80";
  let title = "HeroDrop";
  let body: string;

  if (herodrop?.state === "PUSHED" && (cancelledHere || cancellationPending)) {
    tone = "border-amber-200 bg-amber-50 text-amber-900";
    const number = herodrop.orderNumber ?? "the one created there";
    if (cancelledHere) {
      title = "Cancelled here, still live at HeroDrop";
      body = `You cancelled this order in the store, but HeroDrop was not told: nothing is sent back to them. HeroDrop order ${number} is still in their dashboard until you cancel it there. Cancel it there so no courier is dispatched to the buyer.`;
    } else {
      title = "The buyer asked to cancel";
      body = `If you approve the cancellation here, cancel the order at HeroDrop too: HeroDrop order ${number} stays live in their dashboard, because nothing is sent back to them.`;
    }
  } else if (!herodrop) {
    body = pendingConfirmation
      ? "Not sent yet. HeroDrop receives the order when you confirm it, not when the buyer submits it."
      : "This order was confirmed before HeroDrop was connected, so it was never sent. Enter it in the HeroDrop dashboard if it is still live.";
  } else if (herodrop.state === "PUSHED") {
    tone = "border-emerald-200 bg-emerald-50 text-emerald-900";
    title = "Sent to HeroDrop";
    const numberLine = herodrop.orderNumber
      ? `HeroDrop order ${herodrop.orderNumber}.`
      : "HeroDrop accepted the order.";
    body = `${numberLine} Its status is in the HeroDrop dashboard and their Telegram alerts; they do not send it back to the store.`;
  } else if (herodrop.state === "FAILED") {
    tone = "border-red-200 bg-red-50 text-red-900";
    title = "HeroDrop did not take this order";
    body = herodrop.lastError ?? "The send failed and HeroDrop gave no reason.";
  } else {
    tone = "border-amber-200 bg-amber-50 text-amber-900";
    title = "Sending to HeroDrop";
    body = herodrop.lastError
      ? `${herodrop.lastError} Press the button to send it again; the same order cannot be created twice.`
      : "A send is in progress. If this stays here, send it again below.";
  }

  const canRetry =
    !pendingConfirmation &&
    !cancelledHere &&
    !cancellationPending &&
    (!herodrop || herodrop.state !== "PUSHED");

  return (
    <div className={`mt-6 rounded-xl border p-6 shadow-sm ${tone}`}>
      <h2 className="text-base font-semibold">{title}</h2>
      <p className="mt-2 text-sm">{body}</p>
      {canRetry ? (
        <form action={retryHerodropPushFormAction} className="mt-3">
          <input type="hidden" name="orderId" value={orderId} />
          <button
            type="submit"
            className="rounded-lg border border-current px-3 py-1.5 text-sm font-medium"
          >
            Send to HeroDrop again
          </button>
        </form>
      ) : null}
    </div>
  );
}
