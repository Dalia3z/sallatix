import type { Metadata } from "next";
import CartPage from "@/app/(fr)/cart/page";

export const metadata: Metadata = {
  title: "سلتك",
  robots: { index: false, follow: true },
  alternates: {
    canonical: "/ar/cart",
    languages: { "fr-MA": "/cart", "ar-MA": "/ar/cart", "x-default": "/cart" },
  },
};

export default function ArabicCart() {
  return <CartPage locale="ar" />;
}
