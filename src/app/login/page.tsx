import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/logo";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage() {
  return (
    <main className="mx-auto w-full max-w-sm px-4 py-16">
      <Logo className="mx-auto mb-6 h-10 w-auto" />
      <h1 className="text-2xl font-bold tracking-tight text-brand-950">Sign in</h1>
      <p className="mt-1 text-sm text-brand-900/70">
        Access your buyer, seller, or delivery account.
      </p>
      <LoginForm />
      <p className="mt-6 text-center text-sm text-brand-900/70">
        New to Sallatix?{" "}
        <Link href="/register" className="font-medium text-brand-600 hover:text-brand-700">
          Create an account
        </Link>
      </p>
    </main>
  );
}
