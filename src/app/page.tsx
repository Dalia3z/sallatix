import Link from "next/link";
import { Logo } from "@/components/logo";

export default function Home() {
  return (
    <main className="mx-auto max-w-5xl px-4 py-16">
      <section className="text-center">
        <Logo className="mx-auto h-16 w-auto" priority />
        <h1 className="mx-auto mt-2 max-w-2xl text-3xl font-bold tracking-tight text-brand-950 sm:text-4xl">
          Sell smarter. Manage better. Deliver with confidence.
        </h1>
        <p className="mx-auto mt-4 max-w-xl text-lg text-brand-900/70">
          A marketplace for Morocco where merchants manage their business and
          buyers shop with confidence.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/products"
            className="rounded-lg bg-brand-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-brand-700"
          >
            Browse products
          </Link>
          <Link
            href="/register"
            className="rounded-lg border border-brand-200 px-5 py-2.5 text-sm font-medium text-brand-900 hover:bg-brand-50"
          >
            Create account
          </Link>
          <Link
            href="/login"
            className="rounded-lg border border-brand-200 px-5 py-2.5 text-sm font-medium text-brand-900 hover:bg-brand-50"
          >
            Sign in
          </Link>
        </div>
      </section>

      <section className="mt-16 grid gap-6 sm:grid-cols-3">
        <div className="rounded-xl border border-brand-100 bg-surface p-6 shadow-sm">
          <h2 className="font-semibold text-brand-950">For buyers</h2>
          <p className="mt-2 text-sm text-brand-900/70">
            Discover products, compare prices, and shop from verified merchants.
          </p>
        </div>
        <div className="rounded-xl border border-brand-100 bg-surface p-6 shadow-sm">
          <h2 className="font-semibold text-brand-950">For sellers</h2>
          <p className="mt-2 text-sm text-brand-900/70">
            List products, manage inventory, and grow your business with clear
            tools.
          </p>
        </div>
        <div className="rounded-xl border border-brand-100 bg-surface p-6 shadow-sm">
          <h2 className="font-semibold text-brand-950">Trusted delivery</h2>
          <p className="mt-2 text-sm text-brand-900/70">
            Coordinated logistics and transparent order tracking.
          </p>
        </div>
      </section>
    </main>
  );
}

