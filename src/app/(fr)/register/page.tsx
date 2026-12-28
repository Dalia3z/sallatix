import type { Metadata } from "next";
import { Link } from "@/components/locale-link";
import { Logo } from "@/components/logo";
import { RegisterForm } from "./register-form";
import { getT, type Locale } from "@/lib/i18n";

// Not a content page, in either language: noindex, follow.
export const metadata: Metadata = {
  title: getT("fr").auth.createAccount,
  robots: { index: false, follow: true },
};

export default async function RegisterPage({
  searchParams,
  locale = "fr",
}: {
  searchParams: Promise<{ role?: string; next?: string }>;
  /** Set by the Arabic route, which renders this same page in Arabic. */
  locale?: Locale;
}) {
  const t = getT(locale);
  const sp = await searchParams;
  const next = String(sp.next ?? "").trim();
  const safeNext = next.startsWith("/") && !next.startsWith("//") ? next : undefined;

  return (
    <main className="mx-auto w-full max-w-[460px] px-4 py-14 md:py-20">
      <Logo className="mx-auto h-9 w-auto" />
      <h1 className="mt-7 text-center font-display text-title font-semibold tracking-tight text-ink">
        {t.auth.createTitle}
      </h1>
      <p className="mt-2 text-center text-body text-sand-700">
        {t.auth.createSubtitle}
      </p>
      <div className="mt-8 rounded-md border border-sand-200 bg-surface p-6 md:p-7">
        <RegisterForm next={safeNext} />
      </div>
      <p className="mt-6 text-center text-body text-sand-700">
        {t.auth.haveAccount}{" "}
        <Link
          href="/login"
          className="font-medium text-brand-700 underline decoration-brand-300 underline-offset-4 hover:decoration-brand-600"
        >
          {t.auth.signIn}
        </Link>
      </p>
    </main>
  );
}
