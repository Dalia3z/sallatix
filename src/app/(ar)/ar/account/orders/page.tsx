import type { Metadata } from "next";
import BuyerOrdersPage from "@/app/(fr)/account/orders/page";

export const metadata: Metadata = {
  title: "طلباتي",
  robots: { index: false, follow: true },
  alternates: {
    canonical: "/ar/account/orders",
    languages: { "fr-MA": "/account/orders", "ar-MA": "/ar/account/orders", "x-default": "/account/orders" },
  },
};

export default function ArabicBuyerOrders() {
  return <BuyerOrdersPage locale="ar" />;
}
