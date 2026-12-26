"use client";

import { useEffect, useState } from "react";
import { SiteHeader, type HeaderUser } from "@/components/site-header";
import { VerifyEmailBanner } from "@/components/verify-email-banner";

type Session = { cartCount: number; user: HeaderUser | null; emailVerified: boolean };

/**
 * The header and the verification banner, hydrated from the session route.
 *
 * They are client-side because the root layout must not read the session: a
 * single cookie read there makes every page dynamic, including the product pages
 * that should be cached at the edge. The first paint is the signed-out header,
 * which is what a visitor sees; a signed-in visitor's cart count and account
 * link appear as soon as the summary arrives, a few hundred milliseconds later.
 */
export function SiteChrome({
  categories,
  phone,
}: {
  categories: Array<{ name: string; slug: string }>;
  phone: string | null;
}) {
  const [session, setSession] = useState<Session>({ cartCount: 0, user: null, emailVerified: true });

  useEffect(() => {
    let active = true;
    fetch("/api/session", { cache: "no-store", credentials: "same-origin" })
      .then((response) => (response.ok ? response.json() : null))
      .then((data: Session | null) => {
        if (active && data) setSession(data);
      })
      .catch(() => {
        // A failed summary leaves the signed-out header, which is safe: nothing
        // in it claims to know who you are.
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <>
      {session.emailVerified ? null : <VerifyEmailBanner />}
      <SiteHeader
        cartCount={session.cartCount}
        user={session.user}
        categories={categories}
        phone={phone}
      />
    </>
  );
}
