import Image from "next/image";
import Link from "next/link";
import { t } from "@/lib/i18n";

/**
 * Homepage hero.
 *
 * This replaces a three-slide autoplaying carousel. The carousel cost a client
 * component, three slide images and a rotating headline whose copy was generic
 * ("Deals you'll love"). A store this size is better served by one screen that
 * says what the shop is, what it sells, and how you pay for it.
 *
 * The photo is the LCP element on a phone, so it keeps the priority hint, the
 * art-directed crops (a portrait crop for phones, a wide one for desktop) and
 * quality 60, which is invisible behind the scrim and about a third lighter.
 */
const IMG_BASE = "https://pub-d1b8352f0d05427888cd891ad28745e4.r2.dev/hero";
const HERO_QUALITY = 60;

export function HomeHero() {
  return (
    <section className="relative overflow-hidden border-b border-brand-100 bg-brand-950">
      {/* Shorter on a phone than the old 4/5 frame: the first product row has to
          be visible without a scroll, which is the point of the shelf below. */}
      <div className="relative aspect-[16/12] sm:aspect-[16/9] md:aspect-[12/5]">
        <Image
          src={`${IMG_BASE}/moroccan-marketplace-mobile.png`}
          alt=""
          fill
          sizes="(max-width: 767px) 100vw, 1px"
          quality={HERO_QUALITY}
          priority
          fetchPriority="high"
          className="object-cover md:hidden"
        />
        <Image
          src={`${IMG_BASE}/moroccan-marketplace-desktop.png`}
          alt=""
          fill
          sizes="(min-width: 768px) 100vw, 1px"
          quality={HERO_QUALITY}
          priority
          fetchPriority="high"
          className="hidden object-cover md:block"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-brand-950/92 via-brand-950/72 to-brand-950/25" />

        <div className="absolute inset-0 flex items-center">
          <div className="mx-auto w-full max-w-7xl px-4">
            <div className="max-w-xl">
              <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-accent-400 sm:text-xs">
                {t.home.heroEyebrow}
              </p>
              <h1 className="mt-2 text-[22px] font-bold leading-[1.15] tracking-tight text-white sm:text-4xl lg:text-[44px]">
                {t.home.heroTitle}
              </h1>
              <p className="mt-2 max-w-md text-[13px] leading-relaxed text-white/80 sm:mt-3 sm:text-base">
                {t.home.heroSubtitle}
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-2 sm:mt-6 sm:gap-3">
                <Link
                  href="/products"
                  className="rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-500 sm:px-6 sm:py-3"
                >
                  {t.home.heroPrimary}
                </Link>
                <Link
                  href="/categories"
                  className="rounded-lg border border-white/30 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-white/10 sm:px-6 sm:py-3"
                >
                  {t.home.heroSecondary}
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
