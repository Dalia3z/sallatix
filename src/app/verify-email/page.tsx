import Link from "next/link";
import { prisma } from "@/lib/db";
import { verifyEmailVerificationToken } from "@/lib/email/token";

export const metadata = { title: "Verify email" };

export default async function VerifyEmailPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const sp = await searchParams;
  const token = sp.token ?? "";

  let ok = false;
  let message = "This verification link is invalid or has expired.";

  if (token) {
    const payload = verifyEmailVerificationToken(token);
    if (payload) {
      const user = await prisma.user.findUnique({
        where: { id: payload.sub },
        select: { id: true, emailVerifiedAt: true },
      });
      if (user) {
        if (!user.emailVerifiedAt) {
          await prisma.user.update({
            where: { id: user.id },
            data: { emailVerifiedAt: new Date() },
          });
        }
        ok = true;
        message = "Your email has been verified. Thank you!";
      }
    }
  }

  return (
    <main className="mx-auto max-w-md px-4 py-16 text-center">
      <div className="text-4xl">{ok ? "✅" : "⚠️"}</div>
      <h1 className="mt-4 text-2xl font-bold tracking-tight text-brand-950">
        {ok ? "Email verified" : "Verification failed"}
      </h1>
      <p className="mt-2 text-sm text-brand-900/70">{message}</p>
      <Link
        href="/"
        className="mt-6 inline-block rounded-lg bg-brand-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-brand-700"
      >
        Continue
      </Link>
    </main>
  );
}
