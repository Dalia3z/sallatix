import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/logo";
import { LoginForm } from "./login-form";
import { getT } from "@/lib/i18n";

export const metadata: Metadata = { title: getT("fr").auth.signIn };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const t = getT();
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
