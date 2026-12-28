import type { Metadata } from "next";
import LoginPage from "@/app/(fr)/login/page";
import { getT } from "@/lib/i18n";

/**
 * The sign-in page, in Arabic. A shopper who reads Arabic must not be sent to a
 * French form, or to a 404, at the door.
 */
export const metadata: Metadata = {
  title: getT("ar").auth.signIn,
  alternates: {
    canonical: "/ar/login",
    languages: { "fr-MA": "/login", "ar-MA": "/ar/login", "x-default": "/login" },
  },
  robots: { index: false, follow: true },
};

export default async function ArabicLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  return <LoginPage locale="ar" searchParams={searchParams} />;
}
