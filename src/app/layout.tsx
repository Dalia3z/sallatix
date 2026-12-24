import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader, type HeaderUser } from "@/components/site-header";
import { TopProgressBar } from "@/components/top-progress-bar";
import { VerifyEmailBanner } from "@/components/verify-email-banner";
import { getSellerIdentity } from "@/components/seller-identity";
import { prisma } from "@/lib/db";
import { getAuthContext } from "@/lib/auth/authorize";
import { getSellerMerchant } from "@/lib/auth/seller";
import { getCartCount } from "@/lib/cart/cart-service";
import { listActiveCategories } from "@/lib/catalog/queries";
import { htmlLang } from "@/lib/i18n";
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
    "Boutique en ligne marocaine : santé, maison, téléphonie et sport à prix en dirhams. Livraison partout au Maroc, paiement à la livraison.",
  applicationName: "Sallatix",
  openGraph: {
    type: "website",
    siteName: "Sallatix",
    locale: "fr_MA",
    title: "Sallatix – Boutique en ligne au Maroc, paiement à la livraison",
    description:
      "Santé, maison, téléphonie et sport à prix en dirhams. Livraison partout au Maroc, paiement à la livraison.",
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
  const [ctx, cartCount, categories] = await Promise.all([
    getAuthContext(),
    getCartCount(),
    listActiveCategories(),
  ]);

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

  // The header's category row is real catalogue data. Empty on a database
  // hiccup, which simply hides the row instead of showing an empty bar.
  const navCategories = (categories.ok ? categories.data : [])
    .filter((c) => c.name.trim().length > 0)
    .slice(0, 6)
    .map((c) => ({ name: c.name, slug: c.slug }));

  const seller = getSellerIdentity();

  return (
    <html lang={htmlLang} dir="ltr">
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
        <SiteHeader
          cartCount={cartCount}
          user={user}
          categories={navCategories}
          phone={seller.phone}
        />
        <div className="flex-1">{children}</div>
        <SiteFooter />
      </body>
    </html>
  );
}
