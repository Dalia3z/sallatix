import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/logo";
import { RegisterForm } from "./register-form";
import { t } from "@/lib/i18n";

export const metadata: Metadata = { title: t.auth.createAccount };

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ role?: string; next?: string }>;
}) {
  const sp = await searchParams;
  const next = String(sp.next ?? "").trim();
  const safeNext = next.startsWith("/") && !next.startsWith("//") ? next : undefined;

  return (
    <main className="mx-auto flex min-h-[70vh] w-full max-w-md flex-col justify-center px-4 py-16">
      <div className="rounded-2xl border border-brand-100 bg-surface p-8 shadow-card">
        <Logo className="mx-auto mb-6 h-10 w-auto" />
        <h1 className="text-center text-2xl font-bold tracking-tight text-brand-950">
          {t.auth.createTitle}
        </h1>
        <p className="mt-1 text-center text-sm text-brand-900/70">
          {t.auth.createSubtitle}
        </p>
        <RegisterForm next={safeNext} />
      </div>
      <p className="mt-6 text-center text-sm text-brand-900/70">
        {t.auth.haveAccount}{" "}
        <Link href="/login" className="font-medium text-brand-600 hover:text-brand-700">
          {t.auth.signIn}
        </Link>
      </p>
    </main>
  );
}
