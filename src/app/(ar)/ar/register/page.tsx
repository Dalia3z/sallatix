import type { Metadata } from "next";
import RegisterPage from "@/app/(fr)/register/page";
import { getT } from "@/lib/i18n";

/** Creating an account, in Arabic. */
export const metadata: Metadata = {
  title: getT("ar").auth.createAccount,
  alternates: {
    canonical: "/ar/register",
    languages: { "fr-MA": "/register", "ar-MA": "/ar/register", "x-default": "/register" },
  },
  robots: { index: false, follow: true },
};

export default async function ArabicRegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ role?: string; next?: string }>;
}) {
  return <RegisterPage locale="ar" searchParams={searchParams} />;
}
