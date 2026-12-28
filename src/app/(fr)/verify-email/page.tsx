import { Link } from "@/components/locale-link";
import { prisma } from "@/lib/db";
import type { Locale } from "@/lib/i18n";
import { verifyEmailVerificationToken } from "@/lib/email/token";
import { IconCheck } from "@/components/icons";

// The confirmation link is a one-time action, not a page to index.
export const metadata = {
  title: "Confirmation de l'adresse e-mail",
  robots: { index: false, follow: true },
};

const COPY = {
  fr: {
    okTitle: "Adresse confirmée",
    failTitle: "Confirmation impossible",
    invalid:
      "Ce lien de confirmation n'est plus valide. Demandez-en un nouveau depuis votre compte.",
    done: "Votre adresse e-mail est confirmée. Merci !",
    again: "Continuer",
  },
  ar: {
    okTitle: "تم تأكيد البريد الإلكتروني",
    failTitle: "تعذّر التأكيد",
    invalid: "رابط التأكيد هذا لم يعد صالحًا. اطلب رابطًا جديدًا من حسابك.",
    done: "تم تأكيد بريدك الإلكتروني. شكرًا!",
    again: "متابعة",
  },
} as const;

export default async function VerifyEmailPage({
  searchParams,
  locale = "fr",
}: {
  searchParams: Promise<{ token?: string }>;
  /** Set by the Arabic route, which renders this same page in Arabic. */
  locale?: Locale;
}) {
  const copy = COPY[locale];
  const sp = await searchParams;
  const token = sp.token ?? "";

  let ok = false;
  let message: string = copy.invalid;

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
        message = copy.done;
      }
    }
  }

  return (
    <main className="mx-auto max-w-[460px] px-4 py-16 text-center md:py-20">
      <span
        className={`inline-flex h-12 w-12 items-center justify-center rounded-full border ${
          ok
            ? "border-brand-200 bg-brand-50 text-brand-700"
            : "border-sand-300 bg-sand-50 text-sand-600"
        }`}
      >
        <IconCheck className="h-6 w-6" />
      </span>
      <h1 className="mt-5 font-display text-title font-semibold tracking-tight text-ink">
        {ok ? copy.okTitle : copy.failTitle}
      </h1>
      <p className="mt-2 text-body text-sand-700">{message}</p>
      <Link
        href="/"
        className="mt-7 inline-flex h-12 items-center rounded-sm bg-clay-600 px-6 text-body font-semibold text-white shadow-card transition-[background-color,transform] duration-150 ease-out-quad hover:bg-clay-700 active:translate-y-px"
      >
        {copy.again}
      </Link>
    </main>
  );
}
