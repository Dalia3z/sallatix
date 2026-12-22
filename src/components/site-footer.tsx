import Link from "next/link";
import { Logo } from "@/components/logo";

const CATEGORIES = [
  { name: "Electronics", slug: "test-electronics" },
  { name: "Home & Kitchen", slug: "test-home-kitchen" },
  { name: "Fashion", slug: "test-fashion" },
  { name: "Beauty", slug: "test-beauty" },
  { name: "Sports", slug: "test-sports" },
];

export function SiteFooter() {
  return (
    <footer className="border-t border-brand-100 bg-surface">
      <div className="border-b border-brand-100">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-8 sm:flex-row">
          <div>
            <h3 className="text-lg font-bold tracking-tight text-brand-950">
              Stay in the loop
            </h3>
            <p className="text-sm text-brand-900/60">
              Get the latest deals and new arrivals straight to your inbox.
            </p>
          </div>
          <div className="flex w-full max-w-sm gap-2">
            <input
              type="email"
              placeholder="Your email address"
              className="w-full rounded-lg border border-brand-200 bg-surface px-3 py-2 text-sm text-brand-950 outline-none focus:border-brand-500"
            />
            <button
              type="button"
              className="shrink-0 rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"
            >
              Subscribe
            </button>
          </div>
        </div>
      </div>

      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <Logo className="h-8 w-auto" />
          <p className="mt-3 text-sm text-brand-900/70">
            Products delivered across Morocco. Pay cash on delivery.
          </p>
        </div>

        <div>
          <h3 className="text-sm font-semibold text-brand-950">Shop</h3>
          <ul className="mt-3 space-y-2 text-sm">
            <li>
              <Link href="/products" className="text-brand-900/70 hover:text-brand-900">
                All products
              </Link>
            </li>
            <li>
              <Link href="/categories" className="text-brand-900/70 hover:text-brand-900">
                All categories
              </Link>
            </li>
            {CATEGORIES.map((c) => (
              <li key={c.slug}>
                <Link
                  href={`/products?category=${c.slug}`}
                  className="text-brand-900/70 hover:text-brand-900"
                >
                  {c.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-semibold text-brand-950">Work with us</h3>
          <ul className="mt-3 space-y-2 text-sm">
            <li>
              <Link href="/register?role=seller" className="text-brand-900/70 hover:text-brand-900">
                Open a store
              </Link>
            </li>
            <li>
              <Link
                href="/register?role=carrier_operator"
                className="text-brand-900/70 hover:text-brand-900"
              >
                Become a livreur
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-semibold text-brand-950">Account</h3>
          <ul className="mt-3 space-y-2 text-sm">
            <li>
              <Link href="/login" className="text-brand-900/70 hover:text-brand-900">
                Sign in
              </Link>
            </li>
            <li>
              <Link href="/register" className="text-brand-900/70 hover:text-brand-900">
                Create account
              </Link>
            </li>
            <li>
              <Link href="/account/orders" className="text-brand-900/70 hover:text-brand-900">
                My orders
              </Link>
            </li>
            <li>
              <Link href="/cart" className="text-brand-900/70 hover:text-brand-900">
                Cart
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-brand-100 py-4 text-center text-xs text-brand-900/50">
        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
          <span>© {new Date().getFullYear()} Sallatix. All rights reserved.</span>
          <Link href="/delivery-and-returns" className="hover:text-brand-900">
            Delivery and returns
          </Link>
          <Link href="/privacy" className="hover:text-brand-900">
            Privacy Policy
          </Link>
          <Link href="/terms" className="hover:text-brand-900">
            Terms of Use
          </Link>
          <Link href="/contact" className="hover:text-brand-900">
            Contact Us
          </Link>
        </div>
      </div>
    </footer>
  );
}
