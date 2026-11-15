import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/logo";
import { RegisterForm } from "./register-form";

export const metadata: Metadata = { title: "Create account" };

export default function RegisterPage() {
  return (
    <main className="mx-auto w-full max-w-sm px-4 py-16">
      <Logo className="mx-auto mb-6 h-10 w-auto" />
      <h1 className="text-2xl font-bold tracking-tight text-brand-950">Create account</h1>
      <p className="mt-1 text-sm text-brand-900/70">
        Create a buyer account. Seller tools become available after you set up a store.
      </p>
      <RegisterForm />
      <p className="mt-6 text-center text-sm text-brand-900/70">
        Already have an account?{" "}
        <Link href="/login" className="font-medium text-brand-600 hover:text-brand-700">
          Sign in
        </Link>
      </p>
    </main>
  );
}
