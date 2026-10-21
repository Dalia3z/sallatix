import { redirect } from "next/navigation";
import { getAuthContext } from "@/lib/auth/authorize";
import { getSellerMerchant } from "@/lib/auth/seller";
import { OnboardingForm } from "./onboarding-form";

export default async function OnboardingPage() {
  const ctx = await getAuthContext();
  if (!ctx) redirect("/login");

  const merchant = await getSellerMerchant(ctx.userId);
  if (merchant) redirect("/dashboard");

  return (
    <div className="mx-auto w-full max-w-md">
      <h1 className="text-2xl font-bold tracking-tight text-brand-950">Set up your store</h1>
      <p className="mt-1 text-sm text-brand-900/70">
        Create your merchant profile to start listing products.
      </p>
      <OnboardingForm />
    </div>
  );
}
