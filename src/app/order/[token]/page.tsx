import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/db";
import { formatMinorUnits } from "@/lib/domain/money";
import { verifyOrderLinkToken } from "@/lib/order-link";
import { autoTone, formatDateTime, StatusBadge } from "@/app/admin/_components/ui";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Your order",
  robots: { index: false, follow: false },
};

function Unavailable() {
  return (
    <main className="mx-auto max-w-xl px-4 py-16 text-center">
      <h1 className="text-xl font-bold text-brand-950">This order link is not valid</h1>
      <p className="mt-2 text-sm text-brand-900/70">
        The link may have expired. If you placed an order and need it looked up,
        contact us and quote your order reference.
      </p>
      <Link href="/contact" className="mt-4 inline-block text-sm font-medium text-brand-600">
        Contact us
      </Link>
    </main>
  );
}

/**
 * Public order page, reached through a signed link (see lib/order-link).
 *
 * Guests have no account to sign in to, so this is how they check their order:
 * the link they were given, and nothing else. Registered buyers can use their
 * account area, which needs no link.
 */
export default async function OrderLinkPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const target = verifyOrderLinkToken(token);
  if (!target) return <Unavailable />;

  if (target.kind === "group") {
    const group = await prisma.orderGroup.findUnique({
      where: { id: target.id },
      include: {
        shippingAddress: true,
        orders: {
          include: {
            merchant: { select: { name: true } },
            items: true,
          },
          orderBy: { createdAt: "asc" },
        },
      },
    });
    if (!group) return <Unavailable />;

    return (
      <main className="mx-auto max-w-3xl px-4 py-12">
        <h1 className="text-2xl font-bold tracking-tight text-brand-950">Your order</h1>
        <p className="mt-2 text-sm text-brand-900/70">
          Placed {formatDateTime(group.createdAt)}. Keep this link: it is how you
          check this order.
        </p>

        <div className="mt-6 space-y-4">
          {group.orders.map((order) => (
            <section
              key={order.id}
              className="rounded-2xl border border-brand-100 bg-surface p-5 shadow-sm"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-brand-950">
                  {order.merchant.name} · {order.reference}
                </h2>
                <StatusBadge label={order.status} tone={autoTone(order.status)} />
              </div>
              <ul className="mt-3 space-y-1 text-sm text-brand-900/80">
                {order.items.map((item) => (
                  <li key={item.id} className="flex justify-between">
                    <span>
                      {item.nameSnapshot} × {item.quantity}
                    </span>
                    <span>{formatMinorUnits(item.lineTotalMinor, item.currency)}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-3 flex justify-between border-t border-brand-100 pt-3 text-sm font-semibold text-brand-950">
                <span>Total</span>
                <span>{formatMinorUnits(order.totalMinor, order.currency)}</span>
              </div>
            </section>
          ))}
        </div>

        <div className="mt-6 rounded-2xl border border-brand-100 bg-surface p-5 shadow-sm">
          <h2 className="text-sm font-semibold text-brand-950">Delivering to</h2>
          {group.shippingAddress ? (
            <div className="mt-2 text-sm text-brand-900/80">
              <p className="font-medium text-brand-950">{group.shippingAddress.recipientName}</p>
              <p>
                {group.shippingAddress.line1}
                {group.shippingAddress.line2 ? `, ${group.shippingAddress.line2}` : ""}
              </p>
              <p>{group.shippingAddress.city}</p>
              <p>{group.shippingAddress.phone}</p>
            </div>
          ) : (
            <p className="mt-2 text-sm text-brand-900/60">No address on this order.</p>
          )}
          <p className="mt-3 text-xs text-brand-900/60">
            You pay cash on delivery. Questions? Use the contact page and quote your
            reference.
          </p>
        </div>
      </main>
    );
  }

  const order = await prisma.order.findUnique({
    where: { id: target.id },
    include: {
      merchant: { select: { name: true } },
      items: true,
      shippingAddress: true,
    },
  });
  if (!order) return <Unavailable />;

  return (
    <main className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="text-2xl font-bold tracking-tight text-brand-950">
        Your order {order.reference}
      </h1>
      <p className="mt-2 text-sm text-brand-900/70">
        Placed {formatDateTime(order.createdAt)}. Keep this link: it is how you check
        this order.
      </p>

      <section className="mt-6 rounded-2xl border border-brand-100 bg-surface p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-brand-950">{order.merchant.name}</h2>
          <StatusBadge label={order.status} tone={autoTone(order.status)} />
        </div>
        <ul className="mt-3 space-y-1 text-sm text-brand-900/80">
          {order.items.map((item) => (
            <li key={item.id} className="flex justify-between">
              <span>
                {item.nameSnapshot} × {item.quantity}
              </span>
              <span>{formatMinorUnits(item.lineTotalMinor, item.currency)}</span>
            </li>
          ))}
        </ul>
        <div className="mt-3 flex justify-between border-t border-brand-100 pt-3 text-sm font-semibold text-brand-950">
          <span>Total</span>
          <span>{formatMinorUnits(order.totalMinor, order.currency)}</span>
        </div>
      </section>

      <div className="mt-6 rounded-2xl border border-brand-100 bg-surface p-5 shadow-sm">
        <h2 className="text-sm font-semibold text-brand-950">Delivering to</h2>
        {order.shippingAddress ? (
          <div className="mt-2 text-sm text-brand-900/80">
            <p className="font-medium text-brand-950">{order.shippingAddress.recipientName}</p>
            <p>
              {order.shippingAddress.line1}
              {order.shippingAddress.line2 ? `, ${order.shippingAddress.line2}` : ""}
            </p>
            <p>{order.shippingAddress.city}</p>
            <p>{order.shippingAddress.phone}</p>
          </div>
        ) : (
          <p className="mt-2 text-sm text-brand-900/60">No address on this order.</p>
        )}
      </div>
    </main>
  );
}
