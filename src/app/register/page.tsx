import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/logo";
import { RegisterForm } from "./register-form";

export const metadata: Metadata = { title: "Create account" };

const VALID_ROLES = new Set(["BUYER", "SELLER", "CARRIER_OPERATOR"]);

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ role?: string; next?: string }>;
}) {
  const sp = await searchParams;
  const requested = String(sp.role ?? "").trim().toUpperCase();
  const initialRole = VALID_ROLES.has(requested) ? requested : "BUYER";
  const next = String(sp.next ?? "").trim();
  const safeNext = next.startsWith("/") && !next.startsWith("//") ? next : undefined;

  return (
    <main className="mx-auto flex min-h-[70vh] w-full max-w-md flex-col justify-center px-4 py-16">
      <div className="rounded-2xl border border-brand-100 bg-surface p-8 shadow-card">
        <Logo className="mx-auto mb-6 h-10 w-auto" />
        <h1 className="text-center text-2xl font-bold tracking-tight text-brand-950">
          Create your account
        </h1>
        <p className="mt-1 text-center text-sm text-brand-900/70">
          Join Sallatix as a buyer, seller, or delivery partner.
        </p>
        <RegisterForm initialRole={initialRole} next={safeNext} />
      </div>
      <p className="mt-6 text-center text-sm text-brand-900/70">
        Already have an account?{" "}
        <Link href="/login" className="font-medium text-brand-600 hover:text-brand-700">
          Sign in
        </Link>
      </p>
    </main>
  );
}
