import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Delivery and returns",
  description:
    "How Sallatix delivers your order and how to return something that is not right.",
};

/*
 * NOTHING ON THIS PAGE IS INVENTED POLICY.
 *
 * Every commercial term below is owned by the store and has not been decided
 * yet, so each one is shown as "to be confirmed" instead of a plausible-looking
 * number. Before this page goes in front of buyers it needs, from the store
 * owner:
 *
 *   1. Delivery fee - a flat amount, or free above a threshold (and the
 *      threshold itself).
 *   2. Delivery time - how many working days to Casablanca/Rabat and to other
 *      cities, if they differ.
 *   3. Delivery area - which cities are served, and what happens outside them.
 *   4. Return window - how many days after delivery a return is accepted.
 *   5. Return conditions - unopened only, tags on, hygiene exceptions, etc.
 *   6. Who pays return shipping - the buyer or the store.
 *   7. Refund method and timing for cash-on-delivery orders - cash, transfer,
 *      store credit, and how long it takes.
 *   8. Who the buyer contacts to start a return - the contact form, a phone
 *      number, or WhatsApp.
 *
 * When those exist, replace the Confirmed/ToBeConfirmed blocks with the real
 * terms. The structure and the links do not need to change.
 */

function Pending({ children }: { children: React.ReactNode }) {
  return (
    <p className="mt-1 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
      <span className="font-medium">To be confirmed.</span> {children}
    </p>
  );
}

export default function DeliveryAndReturnsPage() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-12">
      <h1 className="text-2xl font-bold tracking-tight text-brand-950">
        Delivery and returns
      </h1>
      <p className="mt-2 text-sm text-brand-900/70">
        What happens after you place an order, and what to do if something is not
        right.
      </p>

      <section className="mt-8">
        <h2 className="text-lg font-bold tracking-tight text-brand-950">Payment</h2>
        <p className="mt-2 text-sm text-brand-900/80">
          You pay cash when your order is delivered. You are not charged when you
          place the order, and you do not need a card or an account.
        </p>
      </section>

      <section className="mt-8">
        <h2 className="text-lg font-bold tracking-tight text-brand-950">Delivery</h2>

        <h3 className="mt-4 text-sm font-semibold text-brand-950">Cost</h3>
        <Pending>
          The delivery fee is set per product and is shown on the product page.
        </Pending>

        <h3 className="mt-4 text-sm font-semibold text-brand-950">Time</h3>
        <Pending>
          We have not published a delivery time yet. It will be stated here before
          you order.
        </Pending>

        <h3 className="mt-4 text-sm font-semibold text-brand-950">Where we deliver</h3>
        <Pending>
          The list of cities we deliver to is not published yet. If your city is not
          covered, the order cannot be delivered and you will not be charged.
        </Pending>
      </section>

      <section className="mt-8">
        <h2 className="text-lg font-bold tracking-tight text-brand-950">Returns</h2>

        <h3 className="mt-4 text-sm font-semibold text-brand-950">How long you have</h3>
        <Pending>
          The number of days after delivery in which a return is accepted has not
          been published yet.
        </Pending>

        <h3 className="mt-4 text-sm font-semibold text-brand-950">
          What can be returned
        </h3>
        <Pending>
          The conditions for accepting a return are not published yet.
        </Pending>

        <h3 className="mt-4 text-sm font-semibold text-brand-950">
          Who pays for the return
        </h3>
        <Pending>
          Whether the buyer or the store pays return shipping has not been decided
          yet.
        </Pending>

        <h3 className="mt-4 text-sm font-semibold text-brand-950">
          How a refund works
        </h3>
        <Pending>
          Because orders are paid in cash on delivery, the refund method and how long
          it takes will be stated here.
        </Pending>

        <h3 className="mt-4 text-sm font-semibold text-brand-950">Starting a return</h3>
        <p className="mt-1 text-sm text-brand-900/80">
          Use the{" "}
          <Link href="/contact" className="font-medium text-brand-600 hover:text-brand-700">
            contact page
          </Link>{" "}
          and quote your order reference. It is on your order confirmation and on the
          order page you were given after checkout.
        </p>
      </section>

      <section className="mt-8 rounded-xl border border-brand-100 bg-surface p-5">
        <h2 className="text-sm font-semibold text-brand-950">Your order reference</h2>
        <p className="mt-1 text-sm text-brand-900/80">
          Every order gets a reference like <span className="font-mono">ORD-1A2B3C4D</span>.
          Keep it: it is what we use to find your order, whether you have an account
          or not.
        </p>
      </section>
    </main>
  );
}
