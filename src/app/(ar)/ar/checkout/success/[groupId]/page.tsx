import type { Metadata } from "next";
import CheckoutSuccessPage from "@/app/(fr)/checkout/success/[groupId]/page";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "تم تسجيل الطلب",
  robots: { index: false, follow: false },
};

export default function ArabicSuccess({
  params,
}: {
  params: Promise<{ groupId: string }>;
}) {
  return <CheckoutSuccessPage locale="ar" params={params} />;
}
