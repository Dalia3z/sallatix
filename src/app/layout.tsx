import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader, type HeaderUser } from "@/components/site-header";
import { TopProgressBar } from "@/components/top-progress-bar";
import { VerifyEmailBanner } from "@/components/verify-email-banner";
import { prisma } from "@/lib/db";
import { getAuthContext } from "@/lib/auth/authorize";
import { getSellerMerchant } from "@/lib/auth/seller";
import { getCartCount } from "@/lib/cart/cart-service";
import { organizationJsonLd, serializeJsonLd, websiteJsonLd } from "@/lib/seo/structured-data";
import { appBaseUrl } from "@/lib/site-url";
import "./globals.css";

export const metadata: Metadata = {
  // Absolute URLs for canonical links and link previews. Without it Next warns
  // and emits relative Open Graph URLs, which unfurlers ignore.
  metadataBase: new URL(appBaseUrl()),
  title: {
    default: "Sallatix – Boutique en ligne au Maroc, paiement à la livraison",
    template: "%s · Sallatix",
  },
  description:
    "Boutique en ligne marocaine : électronique, maison, mode et beauté à prix en dirhams. Livraison partout au Maroc, paiement à la livraison. الدفع عند الاستلام.",
  applicationName: "Sallatix",
  openGraph: {
    type: "website",
    siteName: "Sallatix",
    locale: "fr_MA",
    title: "Sallatix – Boutique en ligne au Maroc, paiement à la livraison",
    description:
      "Électronique, maison, mode et beauté à prix en dirhams. Livraison partout au Maroc, paiement à la livraison.",
  },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [
      {
        url: "/icons/apple-touch-icon.png",
        sizes: "180x180",
        type: "image/png",
      },
    ],
  },
};

export const viewport: Viewport = {
  themeColor: "#187e66",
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
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: serializeJsonLd([organizationJsonLd(), websiteJsonLd()]),
          }}
        />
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
