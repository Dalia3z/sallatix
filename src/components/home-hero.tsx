import Image from "next/image";
import Link from "next/link";
import { t } from "@/lib/i18n";

/**
 * Homepage hero.
 *
 * One static hero instead of the three-slide autoplaying carousel this used to
 * be: the carousel cost a client component, three slide images and a rotating
 * headline whose copy was generic.
 *
 * Layout is deliberately split by breakpoint rather than overlaid at every size.
 * On a phone the copy sits in normal flow under a banner photo, so the headline
 * can never be clipped by the sticky header or pushed out of a fixed-ratio box,
 * whatever the text length or the browser's font size. From md up there is room
 * to overlay the copy on the photo, which is where the wide crop belongs.
 *
 * The photo is the LCP element on a phone, so it keeps the priority hint, the
 * art-directed crops and quality 60, which is invisible behind the scrim.
 */
const IMG_BASE = "https://pub-d1b8352f0d05427888cd891ad28745e4.r2.dev/hero";
const HERO_QUALITY = 60;

function HeroCopy() {
  return (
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
      {/* Two equal buttons side by side on a phone: same height, centred
          labels, no wrap. At 390px each gets 175px, which fits both labels at
          the body size without shrinking the text. From sm up they go back to
          natural width. */}
      <div className="mt-4 grid grid-cols-2 gap-2 sm:mt-6 sm:flex sm:flex-wrap sm:items-center sm:gap-3">
        <Link
          href="/products"
          className="flex h-11 items-center justify-center whitespace-nowrap rounded-lg bg-brand-600 px-3 text-sm font-semibold text-white transition-colors hover:bg-brand-500 sm:h-auto sm:px-6 sm:py-3"
        >
          {t.home.heroPrimary}
        </Link>
        <Link
          href="/categories"
          className="flex h-11 items-center justify-center whitespace-nowrap rounded-lg border border-white/30 px-3 text-sm font-medium text-white transition-colors hover:bg-white/10 sm:h-auto sm:px-6 sm:py-3"
        >
          {t.home.heroSecondary}
        </Link>
      </div>
    </div>
  );
}

export function HomeHero() {
  return (
    <section className="border-b border-brand-100 bg-brand-950">
      {/* Phone: the photo at its own 4:5 ratio with the copy over its lower part.
          Both live in the same grid cell, the photo in normal flow and the copy
          aligned to the bottom of it, so the row is as tall as the taller of the
          two. If the copy ever grows past the photo (longer text, larger browser
          font size), the row grows and the copy spills onto the dark panel
          instead of being clipped or sliding under the sticky header. There is no
          fixed-ratio box and no overflow-hidden here, which is what caused the
          first clipping bug. */}
      <div className="relative grid md:hidden">
        <Image
          src={`${IMG_BASE}/moroccan-marketplace-mobile.png`}
          alt=""
          width={800}
          height={1000}
          sizes="100vw"
          quality={HERO_QUALITY}
          priority
          fetchPriority="high"
          className="col-start-1 row-start-1 h-auto w-full"
        />
        {/* Scrim: near-opaque across the headline and the body copy, fading to
            nothing at the top of the photo. The lightest part of this photo
            behind the headline is bright sky, so the ramp reaches 0.96 alpha
            before the eyebrow starts. */}
        <div className="col-start-1 row-start-1 self-end bg-[linear-gradient(to_top,rgba(7,37,31,1)_0%,rgba(7,37,31,0.97)_38%,rgba(7,37,31,0.92)_58%,rgba(7,37,31,0.55)_80%,rgba(7,37,31,0)_100%)] px-4 pb-5 pt-24">
          <HeroCopy />
        </div>
      </div>

      {/* Desktop: the wide crop with the copy over it. */}
      <div className="relative hidden aspect-[12/5] md:block">
        <Image
          src={`${IMG_BASE}/moroccan-marketplace-desktop.png`}
          alt=""
          fill
          sizes="100vw"
          quality={HERO_QUALITY}
          priority
          fetchPriority="high"
          className="object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-brand-950/92 via-brand-950/72 to-brand-950/25" />
        <div className="absolute inset-0 flex items-center">
          <div className="mx-auto w-full max-w-7xl px-4">
            <HeroCopy />
          </div>
        </div>
      </div>
    </section>
  );
}
