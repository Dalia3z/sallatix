import type { Metadata } from "next";
import CheckoutPage from "@/app/(fr)/checkout/page";

export const metadata: Metadata = {
  title: "الطلب",
  robots: { index: false, follow: true },
  alternates: {
    canonical: "/ar/checkout",
    languages: { "fr-MA": "/checkout", "ar-MA": "/ar/checkout", "x-default": "/checkout" },
  },
};

export default function ArabicCheckout() {
  return <CheckoutPage locale="ar" />;
}
