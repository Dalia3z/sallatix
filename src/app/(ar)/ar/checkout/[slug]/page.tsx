import type { Metadata } from "next";
import CheckoutPage from "@/app/(fr)/checkout/[slug]/page";

export const metadata: Metadata = {
  title: "الطلب",
  robots: { index: false, follow: true },
};

export default function ArabicSingleCheckout({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return <CheckoutPage locale="ar" params={params} />;
}
