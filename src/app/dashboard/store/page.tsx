import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getAuthContext } from "@/lib/auth/authorize";
import { getSellerMerchant } from "@/lib/auth/seller";
import { StoreSetupForm } from "./store-form";

export default async function StoreSetupPage() {
  const ctx = await getAuthContext();
  if (!ctx) redirect("/login");

  const merchant = await getSellerMerchant(ctx.userId);
  if (!merchant) redirect("/dashboard/onboarding");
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
