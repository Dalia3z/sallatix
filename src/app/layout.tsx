import type { Metadata } from "next";
import { Suspense } from "react";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader, type HeaderUser } from "@/components/site-header";
import { TopProgressBar } from "@/components/top-progress-bar";
import { VerifyEmailBanner } from "@/components/verify-email-banner";
import { prisma } from "@/lib/db";
import { getAuthContext } from "@/lib/auth/authorize";
import { getSellerMerchant } from "@/lib/auth/seller";
import { getCartCount } from "@/lib/cart/cart-service";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Sallatix",
    template: "%s · Sallatix",
  },
  description:
    "Sallatix is a Moroccan online store. Shop electronics, home, fashion and beauty, and pay cash on delivery.",
};

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const [ctx, cartCount] = await Promise.all([getAuthContext(), getCartCount()]);

  let user: HeaderUser | null = null;
  let emailVerified = true;
  if (ctx) {
    const [isSeller, profile] = await Promise.all([
      getSellerMerchant(ctx.userId),
      prisma.user.findUnique({
        where: { id: ctx.userId },
        select: { name: true, emailVerifiedAt: true },
      }),
    ]);
    user = { role: ctx.role, isSeller: !!isSeller, name: profile?.name ?? null };
    emailVerified = !!profile?.emailVerifiedAt;
  }

  return (
    <html lang="en" dir="ltr">
      <body className="flex min-h-screen flex-col antialiased">
        <Suspense fallback={null}>
          <TopProgressBar />
        </Suspense>
        {!emailVerified ? <VerifyEmailBanner /> : null}
        <SiteHeader cartCount={cartCount} user={user} />
        <div className="flex-1">{children}</div>
        <SiteFooter />
      </body>
    </html>
  );
}
