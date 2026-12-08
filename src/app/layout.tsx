import type { Metadata } from "next";
import { Suspense } from "react";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader, type HeaderUser } from "@/components/site-header";
import { TopProgressBar } from "@/components/top-progress-bar";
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
    "Sallatix — marketplace, seller operating system, trust, smart logistics and AI commerce platform.",
};

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const [ctx, cartCount] = await Promise.all([getAuthContext(), getCartCount()]);

  let user: HeaderUser | null = null;
  if (ctx) {
    const [isSeller, profile] = await Promise.all([
      getSellerMerchant(ctx.userId),
      prisma.user.findUnique({
        where: { id: ctx.userId },
        select: { name: true },
      }),
    ]);
    user = { role: ctx.role, isSeller: !!isSeller, name: profile?.name ?? null };
  }

  return (
    <html lang="en" dir="ltr">
      <body className="flex min-h-screen flex-col antialiased">
        <Suspense fallback={null}>
          <TopProgressBar />
        </Suspense>
        <SiteHeader cartCount={cartCount} user={user} />
        <div className="flex-1">{children}</div>
        <SiteFooter />
      </body>
    </html>
  );
}
