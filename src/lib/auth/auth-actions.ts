/**
 * Authentication Server Actions (login, register, logout).
 *
 * Login errors are generic ("Invalid email or password") to avoid account
 * enumeration. Rate limiting is keyed by client IP (not email) for the same
 * reason. Registration is a BUYER-only self-service path — it can never assign
 * an administrative role.
 */
"use server";

import { headers } from "next/headers";
import { getT } from "@/lib/i18n";
import { requestLocale } from "@/lib/i18n/request";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { authenticate } from "./login";
import { getSellerMerchant } from "./seller";
import { getAuthContext } from "./authorize";
import { sendVerificationEmail } from "@/lib/email/verification";
import { isAdminRole, isSelfServiceRole } from "./permissions";
import { hashPassword, passwordIssues } from "./password";
import { checkRateLimit } from "./rate-limit";
import { createSession, destroySession } from "./session-cookie";
import { mergeGuestCartOnLogin } from "@/lib/cart/cart-service";

export interface AuthFormState {
  error?: string;
  ok?: boolean;
}

async function getClientIp(): Promise<string> {
  const h = await headers();
  const forwarded = h.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  return h.get("x-real-ip") ?? "unknown";
}

export async function loginAction(
  _prev: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const t = getT(await requestLocale());
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");

  const ip = await getClientIp();
  const rl = checkRateLimit(`login:${ip}`);
  if (!rl.allowed) {
    return {
      error: `Too many sign-in attempts. Try again in ${rl.retryAfterSeconds ?? 60} seconds.`,
    };
  }

  const user = await authenticate(email, password);
  if (!user) return { error: t.errors.invalidCredentials };

  await createSession(user.id);
  await mergeGuestCartOnLogin(user.id);

  // Where the visitor came from wins over the role default: a buyer who was
  // sent here from checkout must land back in their checkout, cart intact,
  // not on their order history. Same-origin paths only.
  const next = String(formData.get("next") ?? "").trim();
  const safeNext = next.startsWith("/") && !next.startsWith("//") ? next : null;
  if (safeNext) redirect(safeNext);

  if (isAdminRole(user.role)) redirect("/admin");
  if (user.role === "CARRIER_OPERATOR") redirect("/livreur");
  redirect((await getSellerMerchant(user.id)) ? "/dashboard" : "/account/orders");
}

export async function registerAction(
  _prev: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  const t = getT(await requestLocale());
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const name = String(formData.get("name") ?? "").trim();

  if (!email || !email.includes("@")) return { error: t.errors.validEmail };
  if (!name) return { error: t.errors.nameRequired };
  // Every account created from /register is a buyer account. The store has one
  // seller (the owner), so there is no seller or carrier role to choose, and a
  // submitted `role` field is ignored rather than trusted.
  const role = "BUYER" as const;
  const issues = passwordIssues(password);
  if (issues.length > 0) {
    return { error: t.errors.passwordWeak(issues.join(", ")) };
  }

  const ip = await getClientIp();
  const rl = checkRateLimit(`register:${ip}`);
  if (!rl.allowed) {
    return { error: t.errors.tooManyAttempts };
  }

  const existing = await prisma.user.findUnique({
    where: { email },
    select: { id: true },
  });
  if (existing) return { error: t.errors.accountExists };

  const passwordHash = await hashPassword(password);
  const created = await prisma.user.create({
    data: { email, name, passwordHash, role, locale: "ar" },
  });

  await createSession(created.id);
  await mergeGuestCartOnLogin(created.id);
  void sendVerificationEmail(created.id, created.email);
  const next = String(formData.get("next") ?? "").trim();
  if (next.startsWith("/") && !next.startsWith("//")) redirect(next);
  redirect((await getSellerMerchant(created.id)) ? "/dashboard" : "/account/orders");
}

export async function logoutAction(): Promise<void> {
  await destroySession();
  redirect("/");
}

export async function resendVerificationAction(
  _prev: AuthFormState,
): Promise<AuthFormState> {
  const t = getT(await requestLocale());
  void _prev;
  const ctx = await getAuthContext();
  if (!ctx) return { error: t.errors.mustSignIn };
  const user = await prisma.user.findUnique({
    where: { id: ctx.userId },
    select: { email: true, emailVerifiedAt: true },
  });
  if (!user) return { error: t.errors.accountNotFound };
  if (user.emailVerifiedAt) return { ok: true };
  const result = await sendVerificationEmail(ctx.userId, user.email);
  if (!result.ok) return { error: result.error ?? t.errors.emailNotAccepted };
  return { ok: true };
}
