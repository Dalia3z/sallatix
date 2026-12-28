import type { Metadata } from "next";
import VerifyEmailPage from "@/app/(fr)/verify-email/page";

/**
 * The confirmation link from the e-mail, in Arabic.
 *
 * The page itself is the French one rendered with `locale="ar"`: the token is
 * read and consumed the same way, so a confirmation clicked from an Arabic
 * inbox works exactly once, as it should.
 */
export const metadata: Metadata = {
  title: "تأكيد البريد الإلكتروني",
  alternates: {
    canonical: "/ar/verify-email",
    languages: {
      "fr-MA": "/verify-email",
      "ar-MA": "/ar/verify-email",
      "x-default": "/verify-email",
    },
  },
  robots: { index: false, follow: true },
};

export default async function ArabicVerifyEmailPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  return <VerifyEmailPage locale="ar" searchParams={searchParams} />;
}
