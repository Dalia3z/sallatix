import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/logo";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const sp = await searchParams;
  const requested = String(sp.next ?? "").trim();
  const safeNext =
    requested.startsWith("/") && !requested.startsWith("//") ? requested : undefined;

  return (
    <main className="mx-auto flex min-h-[70vh] w-full max-w-sm flex-col justify-center px-4 py-16">
      <div className="rounded-2xl border border-brand-100 bg-surface p-8 shadow-card">
        <Logo className="mx-auto mb-6 h-10 w-auto" />
        <h1 className="text-center text-2xl font-bold tracking-tight text-brand-950">
          Welcome back
        </h1>
        <p className="mt-1 text-center text-sm text-brand-900/70">
          Sign in to your buyer, seller, or delivery account.
        </p>
        <LoginForm next={safeNext} />
      </div>
      <p className="mt-6 text-center text-sm text-brand-900/70">
        New to Sallatix?{" "}
        <Link
          href={safeNext ? `/register?next=${encodeURIComponent(safeNext)}` : "/register"}
          className="font-medium text-brand-600 hover:text-brand-700"
        >
          Create an account
        </Link>
      </p>
    </main>
  );
}
