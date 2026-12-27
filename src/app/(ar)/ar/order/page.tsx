import type { Metadata } from "next";
import OrderTrackingPage from "@/app/(fr)/order/page";

export const metadata: Metadata = {
  title: "تتبّع طلبك",
  description: "تابع حالة طلبك برقم الطلب والبريد الإلكتروني المستعمل عند الطلب.",
  alternates: {
    canonical: "/ar/order",
    languages: { "fr-MA": "/order", "ar-MA": "/ar/order", "x-default": "/order" },
  },
};

export default function ArabicOrderTracking() {
  return <OrderTrackingPage locale="ar" />;
}
