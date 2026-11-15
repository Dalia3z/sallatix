import type { Metadata } from "next";
import { SiteHeader } from "@/components/site-header";
import { getCartCount } from "@/lib/cart/cart-service";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Sallatix",
    template: "%s · Sallatix",
  },
  description:
    "Sallatix — marketplace, seller operating system, trust, smart logistics and AI commerce platform.",
};

/**
 * Root layout.
 *
 * i18n/RTL note: Arabic is the initial-market default and will be introduced as
 * a dedicated vertical slice (locale routing + `dir="rtl"`). The design system
 * already uses CSS logical properties via Tailwind so RTL requires no layout
 * rework. For the current engineering shell, `lang` is a neutral default.
 */
export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const cartCount = await getCartCount();
  return (
    <html lang="en" dir="ltr">
      <body className="min-h-screen antialiased">
        <SiteHeader cartCount={cartCount} />
        {children}
      </body>
    </html>
  );
}
