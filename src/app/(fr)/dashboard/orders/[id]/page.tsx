import { notFound, redirect } from "next/navigation";
import { getAuthContext } from "@/lib/auth/authorize";
import { getSellerMerchant } from "@/lib/auth/seller";
import { getSellerOrder } from "@/lib/commerce/order-queries";
import { formatMinorUnits } from "@/lib/domain/money";
import {
  buildOrderConfirmationMessage,
  buildWhatsAppConfirmationUrl,
  formatMoroccanDirhams,
  normalizeMoroccanPhoneToInternationalDigits,
} from "@/lib/commerce/order-contact-links";
import { autoTone, formatDateTime, StatusBadge } from "@/app/(fr)/admin/_components/ui";
import { OrderActionButtons } from "./order-actions";
import { CodDeliveryPanel } from "./cod-delivery-panel";
import { HerodropDeliveryPanel } from "./herodrop-delivery-panel";

export default async function SellerOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const ctx = await getAuthContext();
  if (!ctx) redirect("/login");
  const merchant = await getSellerMerchant(ctx.userId);
  if (!merchant) redirect("/dashboard/onboarding");

  const result = await getSellerOrder(merchant.id, id);

  if (!result.ok) {
    return (
      <div className="rounded-xl border border-brand-100 bg-surface p-6 text-center text-sm text-brand-900/70">
        Could not load this order. Please try again later.
      </div>
    );
  }
  const order = result.data;
  if (!order) notFound();

  // Which supplier this order belongs to, from the products themselves.
  const hasHerodropItems = order.items.some((item) => item.product?.herodropSku);
  const hasCodItems = order.items.some((item) => item.product && !item.product.herodropSku && item.product.codSku);

  const buyerPhone = order.shippingAddress?.phone ?? null;
  const internationalPhone = buyerPhone
    ? normalizeMoroccanPhoneToInternationalDigits(buyerPhone)
    : null;
  const confirmationMessage = buildOrderConfirmationMessage({
    reference: order.reference,
    items: order.items.map((item) => ({ name: item.nameSnapshot, quantity: item.quantity })),
    totalLabel: order.currency === "MAD"
      ? formatMoroccanDirhams(order.totalMinor)
      : formatMinorUnits(order.totalMinor, order.currency),
  });
  const whatsappUrl = buyerPhone
    ? buildWhatsAppConfirmationUrl(buyerPhone, confirmationMessage)
    : null;

  return (
    <div>
      <h1 className="text-2xl font-bold tracking-tight text-brand-950">
        Order {order.reference}
      </h1>
      <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-brand-900/70">
        <StatusBadge label={order.status} tone={autoTone(order.status)} />
        <span>· Placed {formatDateTime(order.createdAt)}</span>
      </div>

      {/* One panel per supplier the order actually belongs to. A HeroDrop
          order has nothing to send to COD, and a mixed order shows both
          failures, which is the only way the seller can see what went wrong. */}
      {hasHerodropItems ? (
        <HerodropDeliveryPanel
          orderId={order.id}
          status={order.status}
          herodrop={
            order.herodropOrder
              ? {
                  state: order.herodropOrder.state,
                  orderNumber: order.herodropOrder.herodropOrderNumber,
                  lastError: order.herodropOrder.lastError,
                }
              : null
          }
        />
      ) : null}
      {hasHerodropItems && !hasCodItems ? null : (
        <CodDeliveryPanel
          orderId={order.id}
          status={order.status}
          cod={
            order.codOrder
              ? {
                  state: order.codOrder.state,
                  codRef: order.codOrder.codRef,
                  lastStatus: order.codOrder.lastStatus,
                  lastError: order.codOrder.lastError,
                  // A stored history, even an empty one, is the record that COD
                  // was read for this order.
                  checked: order.codOrder.history !== null,
                }
              : null
          }
        />
      )}

      <div className="mt-6 rounded-xl border border-brand-100 bg-surface p-6 shadow-sm">
        <h2 className="text-base font-semibold text-brand-950">Items</h2>
        <div className="mt-3 space-y-3">
          {order.items.map((item) => (
            <div key={item.id} className="flex items-start justify-between gap-4 text-sm">
              <div>
                <p className="font-medium text-brand-950">
                  {item.quantity}× {item.nameSnapshot}
                </p>
                {item.skuSnapshot ? (
                  <p className="text-brand-900/60">SKU: {item.skuSnapshot}</p>
                ) : null}
              </div>
              <p className="font-semibold text-brand-950">
                {formatMinorUnits(item.lineTotalMinor, item.currency)}
              </p>
            </div>
          ))}
        </div>
        <div className="mt-4 flex justify-between border-t border-brand-100 pt-4 text-lg font-semibold text-brand-950">
          <span>Total</span>
          <span>{formatMinorUnits(order.totalMinor, order.currency)}</span>
        </div>
      </div>

      <div className="mt-6 grid gap-6 sm:grid-cols-2">
        <div className="rounded-xl border border-brand-100 bg-surface p-6 shadow-sm">
          <h2 className="text-base font-semibold text-brand-950">Shipping address</h2>
          {order.shippingAddress ? (
            <div className="mt-2 text-sm text-brand-900/80">
              <p className="font-medium text-brand-950">{order.shippingAddress.recipientName}</p>
              <p>{order.shippingAddress.line1}{order.shippingAddress.line2 ? `, ${order.shippingAddress.line2}` : ""}</p>
              <p>{order.shippingAddress.city}</p>
              <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-brand-900/80">
                <span>{order.shippingAddress.phone}</span>
                {internationalPhone ? (
                  <a
                    href={`tel:+${internationalPhone}`}
                    className="inline-flex items-center rounded-md border border-brand-200 px-2.5 py-1 font-medium text-brand-900 hover:bg-brand-50"
                  >
                    Call
                  </a>
                ) : null}
                {whatsappUrl ? (
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center rounded-md bg-brand-900 px-2.5 py-1 font-medium text-white hover:bg-brand-800"
                  >
                    WhatsApp
                  </a>
                ) : null}
              </div>
            </div>
          ) : (
            <p className="mt-2 text-sm text-brand-900/60">—</p>
          )}
        </div>
        <div className="rounded-xl border border-brand-100 bg-surface p-6 shadow-sm">
          <h2 className="text-base font-semibold text-brand-950">History</h2>
          <ul className="mt-2 space-y-2 text-sm">
            {order.events.map((e) => (
              <li key={e.id} className="text-brand-900/80">
                <span className="font-medium text-brand-950">{e.type}</span>
                <span className="text-brand-900/50"> · {formatDateTime(e.createdAt)}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <OrderActionButtons orderId={order.id} status={order.status} />
    </div>
  );
}
