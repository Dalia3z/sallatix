import { redirect } from "next/navigation";
import { getAuthContext } from "@/lib/auth/authorize";
import { getSellerMerchant } from "@/lib/auth/seller";
import { STORE_BRAND_NAME } from "@/lib/store/brand";
import { findClaimableStore } from "@/lib/store/claimable-store";
import { ClaimStorePanel } from "../_components/claim-store-panel";
import { OnboardingForm } from "./onboarding-form";

export default async function OnboardingPage() {
  const ctx = await getAuthContext();
  if (!ctx) redirect("/login");

  const merchant = await getSellerMerchant(ctx.userId);
  if (merchant) redirect("/dashboard");

  // If a live store is waiting for its real owner, linking it is the shorter
  // and correct path; the application form below would create a second store.
  const claimable = await findClaimableStore();

  return (
    <div className="mx-auto w-full max-w-md">
      {claimable ? (
        <div className="mb-6">
          <ClaimStorePanel store={claimable} defaultName={STORE_BRAND_NAME} />
        </div>
      ) : null}
      <h1 className="font-display text-title font-semibold tracking-tight text-ink">
        Ouvrir une boutique
      </h1>
      <p className="mt-2 text-body text-sand-700">
        Envoyez vos informations et votre carte d'identité. Notre équipe examine
        votre demande avant que vous puissiez vendre.
      </p>
      <OnboardingForm />
    </div>
  );
}
