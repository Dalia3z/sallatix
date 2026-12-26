import { retryCodPushFormAction } from "@/lib/commerce/order-actions";

/**
 * What the seller sees about the COD side of an order.
 *
 * A failure has to be visible here: COD refusing an order is not something the
 * seller should discover in the supplier's dashboard days later.
 *
 * The status is the one COD reports, shown with their own wording. Only the
 * states their call centre actually uses are renamed; anything else is shown
 * exactly as it came back, because a status we do not recognise is still
 * information and a made-up label is not.
 */
const COD_STATUS_LABELS: Record<string, string> = {
  new_lead: "New lead",
  to_be_called: "To be called",
  call_center_taken: "With the call centre",
  confirmed: "Confirmed",
  no_response: "No answer",
  unreached: "Unreached",
  wrong_number: "Wrong number",
  double: "Duplicate",
  expired: "Expired",
  canceled: "Cancelled",
  cancelled: "Cancelled",
};

function codStatusLabel(raw: string): string {
  const key = raw.trim().toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
  return COD_STATUS_LABELS[key] ?? raw.trim();
}

export function CodDeliveryPanel({
  orderId,
  status,
  cod,
}: {
  orderId: string;
  status: string;
  cod: {
    state: "PENDING" | "PUSHED" | "FAILED";
    codRef: string | null;
    lastStatus: string | null;
    lastError: string | null;
    /** True once COD has been read for this order, whatever it answered. */
    checked: boolean;
  } | null;
}) {
  const pendingConfirmation = status === "PENDING_CONFIRMATION";

  let tone = "border-brand-100 bg-surface text-brand-900/80";
  let title = "COD Solutions";
  let body: string;

  if (!cod) {
    body = pendingConfirmation
      ? "Not sent yet. COD receives the order when you confirm it, not when the buyer submits it."
      : "This order was confirmed before COD was connected, so it was never sent. Send it from the COD dashboard if it is still live.";
  } else if (cod.state === "PUSHED") {
    tone = "border-emerald-200 bg-emerald-50 text-emerald-900";
    title = "Sent to COD";
    const statusLine = cod.lastStatus
      ? `Their status: ${codStatusLabel(cod.lastStatus)}.`
      : cod.checked
        ? "COD has not reported a status for it yet."
        : "Their status: not read yet.";
    body = cod.codRef
      ? `COD reference ${cod.codRef}. ${statusLine}`
      : `COD order created. ${statusLine}`;
  } else if (cod.state === "FAILED") {
    tone = "border-red-200 bg-red-50 text-red-900";
    title = "COD did not take this order";
    body = cod.lastError ?? "The send failed and COD gave no reason.";
  } else {
    tone = "border-amber-200 bg-amber-50 text-amber-900";
    title = "Sending to COD";
    body = "A send is in progress. If this stays here, send it again below.";
  }

  const canRetry = !pendingConfirmation && (!cod || cod.state !== "PUSHED");

  return (
    <div className={`mt-6 rounded-xl border p-6 shadow-sm ${tone}`}>
      <h2 className="text-base font-semibold">{title}</h2>
      <p className="mt-2 text-sm">{body}</p>
      {canRetry ? (
        <form action={retryCodPushFormAction} className="mt-3">
          <input type="hidden" name="orderId" value={orderId} />
          <button
            type="submit"
            className="rounded-lg border border-current px-3 py-1.5 text-sm font-medium"
          >
            Send to COD again
          </button>
        </form>
      ) : null}
    </div>
  );
}
