import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getAuthContext } from "@/lib/auth/authorize";
import { getSellerMerchant } from "@/lib/auth/seller";
import { STORE_BRAND_NAME } from "@/lib/store/brand";
import { findClaimableStore } from "@/lib/store/claimable-store";
import { ClaimStorePanel } from "../_components/claim-store-panel";
import { StoreSetupForm } from "./store-form";

export default async function StoreSetupPage() {
  const ctx = await getAuthContext();
  if (!ctx) redirect("/login");

  const merchant = await getSellerMerchant(ctx.userId);
  if (!merchant) {
    // No store on this account. If the database holds a store owned by a
    // leftover test account, offer to link it here instead of bouncing to the
    // application form: otherwise the store can never be managed at all.
    const claimable = await findClaimableStore();
    if (!claimable) redirect("/dashboard/onboarding");
    return (
      <div className="mx-auto w-full max-w-xl">
        <h1 className="text-2xl font-bold tracking-tight text-brand-950">
          Store settings
        </h1>
        <div className="mt-4">
          <ClaimStorePanel store={claimable} defaultName={STORE_BRAND_NAME} />
        </div>
      </div>
    );
  }
  if (merchant.status !== "ACTIVE") redirect("/dashboard");

  const profile = await prisma.merchant.findUnique({
    where: { id: merchant.id },
    select: {
      name: true,
      description: true,
      logoImageUrl: true,
      coverImageUrl: true,
      operatingHours: true,
      city: true,
      region: true,
      phone: true,
    },
  });

  return (
    <div className="mx-auto w-full max-w-xl">
      <h1 className="text-2xl font-bold tracking-tight text-brand-950">
        Store settings
      </h1>
      <p className="mt-1 text-sm text-brand-900/70">
        Complete your store profile to build buyer trust.
      </p>
      <StoreSetupForm profile={profile} />
    </div>
  );
}
