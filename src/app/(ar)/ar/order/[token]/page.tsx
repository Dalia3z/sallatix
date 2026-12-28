import type { Metadata } from "next";
import OrderLinkPage from "@/app/(fr)/order/[token]/page";

/**
 * The signed order link from the confirmation e-mail, in Arabic.
 *
 * Same token, same page, Arabic copy: a guest buyer who reads Arabic gets their
 * order in their own language instead of a 404 or a French page.
 */
export const metadata: Metadata = {
  title: "طلبك",
  robots: { index: false, follow: false },
};

export default async function ArabicOrderLinkPage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ confirmation?: string }>;
}) {
  return <OrderLinkPage locale="ar" params={params} searchParams={searchParams} />;
}
