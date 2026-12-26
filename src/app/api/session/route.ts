import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getAuthContext } from "@/lib/auth/authorize";
import { getSellerMerchant } from "@/lib/auth/seller";
import { getCartCount } from "@/lib/cart/cart-service";
import type { HeaderUser } from "@/components/site-header";

/**
 * The session-dependent bits of the chrome: cart count, who is signed in, and
 * whether their email is verified.
 *
 * The root layout used to read all three, which made every page on the site
 * dynamic - a product page could not be cached at the edge because its header
 * knew your cart count. The layout is session-free now and this route answers
 * the same question for the header, which asks it from the browser.
 *
 * Never cached: the answer is different for every visitor.
 */
export const dynamic = "force-dynamic";

export async function GET() {
  const noStore = { "Cache-Control": "private, no-store, max-age=0, must-revalidate" };

  const [ctx, cartCount] = await Promise.all([getAuthContext(), getCartCount()]);
  if (!ctx) {
    return NextResponse.json({ cartCount, user: null, emailVerified: true }, { headers: noStore });
  }

  const [isSeller, profile] = await Promise.all([
    getSellerMerchant(ctx.userId),
    prisma.user.findUnique({
      where: { id: ctx.userId },
      select: { name: true, emailVerifiedAt: true },
    }),
  ]);
  const user: HeaderUser = { role: ctx.role, isSeller: !!isSeller, name: profile?.name ?? null };

  return NextResponse.json(
    { cartCount, user, emailVerified: !!profile?.emailVerifiedAt },
    { headers: noStore },
  );
}
