import type { Metadata } from "next";
import BuyerOrderDetailPage from "@/app/(fr)/account/orders/[id]/page";

export const metadata: Metadata = {
  title: "تفاصيل الطلب",
  robots: { index: false, follow: true },
  alternates: {
    canonical: "/ar/account/orders",
    languages: { "fr-MA": "/account/orders", "ar-MA": "/ar/account/orders", "x-default": "/account/orders" },
  },
};

export default async function ArabicBuyerOrderDetail({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return <BuyerOrderDetailPage params={params} locale="ar" />;
}
