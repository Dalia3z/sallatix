import type { Metadata } from "next";
import { Link } from "@/components/locale-link";
import { Logo } from "@/components/logo";
import { LoginForm } from "./login-form";
import { getT, type Locale } from "@/lib/i18n";

// Not a content page: a sign-in form has nothing for a search engine and no
// reason to sit in an index. Same directive as its Arabic twin.
export const metadata: Metadata = {
  title: getT("fr").auth.signIn,
  robots: { index: false, follow: true },
};

export default async function LoginPage({
  searchParams,
  locale = "fr",
}: {
  searchParams: Promise<{ next?: string }>;
  /** Set by the Arabic route, which renders this same page in Arabic. */
  locale?: Locale;
}) {
  const t = getT(locale);
  const sp = await searchParams;
  const requested = String(sp.next ?? "").trim();
  const safeNext =
    requested.startsWith("/") && !requested.startsWith("//") ? requested : undefined;

  return (
    <main className="mx-auto w-full max-w-[420px] px-4 py-14 md:py-20">
      <Logo className="mx-auto h-9 w-auto" />
      <h1 className="mt-7 text-center font-display text-title font-semibold tracking-tight text-ink">
        {t.auth.signInTitle}
      </h1>
      <p className="mt-2 text-center text-body text-sand-700">
        {t.auth.signInSubtitle}
      </p>
      <div className="mt-8 rounded-md border border-sand-200 bg-surface p-6 md:p-7">
        <LoginForm next={safeNext} />
      </div>
      <p className="mt-6 text-center text-body text-sand-700">
        {t.auth.newHere}{" "}
        <Link
          href={safeNext ? `/register?next=${encodeURIComponent(safeNext)}` : "/register"}
          className="font-medium text-brand-700 underline decoration-brand-300 underline-offset-4 hover:decoration-brand-600"
        >
          {t.auth.createAccount}
        </Link>
      </p>
    </main>
  );
}
