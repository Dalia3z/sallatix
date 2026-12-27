import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { getAuthContext } from "@/lib/auth/authorize";
import { getSellerMerchant, type SellerMerchant } from "@/lib/auth/seller";
import { SellerShell } from "./_components/seller-shell";

/**
 * Seller area layout (/dashboard). Requires an authenticated user; the merchant
 * (if any) is loaded server-side and drives the navigation. A user who has not
 * yet created a store is shown the onboarding path, not seller tools.
 */
export default async function DashboardLayout({ children }: { children: ReactNode }) {
  const ctx = await getAuthContext();
  if (!ctx) redirect("/login");

  const merchant: SellerMerchant | null = await getSellerMerchant(ctx.userId);

  return <SellerShell merchant={merchant}>{children}</SellerShell>;
}
