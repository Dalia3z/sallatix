"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { t } from "@/lib/i18n";

/**
 * Homepage hero: three photos, one headline.
 *
 * Aissa wants the hero to show that the store has more than one image, so the
 * photos rotate behind the same copy. The copy does not rotate: it says what the
 * shop is and how you pay, which is true of every slide, and a headline that
 * changes every few seconds is the thing that made the old carousel feel
 * templated.
 *
 * Cost control, because the first slide is the LCP element on a phone:
 *  - slide one is the only image in the document at first paint, with priority,
 *    so it is the one the browser fetches first;
 *  - the other two mount a couple of seconds later, once LCP has been recorded;
 *  - slide one stays in normal flow at its own aspect ratio, so the space is
 *    reserved before anything loads and the other slides can only overlay it:
 *    the row never changes height, so CLS stays at zero;
 *  - the copy sits in the same grid cell as the photos, bottom-aligned, so it
 *    can never be clipped by a fixed-ratio box the way the first version was.
 *
 * Motion: 6.5s per slide, paused on hover and while the tab is hidden, and no
 * auto-rotation at all when the reader has asked for reduced motion. The dots
 * are real buttons, reachable by keyboard, labelled in French.
 */
const IMG_BASE = "https://pub-d1b8352f0d05427888cd891ad28745e4.r2.dev/hero";
const HERO_QUALITY = 60;
const SLIDES = ["moroccan-marketplace", "new-drops", "deals"] as const;
const ROTATE_MS = 6500;
const WARM_DELAY_MS = 2500;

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
  );
}

/** Near-opaque behind the headline, fading to nothing at the top of the photo. */
const SCRIM =
  "bg-[linear-gradient(to_top,rgba(7,37,31,1)_0%,rgba(7,37,31,0.97)_38%,rgba(7,37,31,0.92)_58%,rgba(7,37,31,0.55)_80%,rgba(7,37,31,0)_100%)]";

export function HomeHero() {
  const [index, setIndex] = useState(0);
  const [warm, setWarm] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    const id = setTimeout(() => setWarm(true), WARM_DELAY_MS);
    return () => clearTimeout(id);
  }, []);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const apply = () => setReduceMotion(query.matches);
    apply();
    query.addEventListener("change", apply);
    return () => query.removeEventListener("change", apply);
  }, []);

  useEffect(() => {
    const onVisibility = () => setHidden(document.visibilityState === "hidden");
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  useEffect(() => {
    if (hovered || hidden || reduceMotion) return;
    const id = setTimeout(() => setIndex((i) => (i + 1) % SLIDES.length), ROTATE_MS);
    return () => clearTimeout(id);
  }, [index, hovered, hidden, reduceMotion]);

  return (
    <section
      aria-roledescription="carrousel"
      aria-label={t.home.carouselLabel}
      className="relative border-b border-brand-100 bg-brand-950"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {/* Phone: the photo at its own 4:5 ratio, the copy over its lower part. */}
      <div className="relative grid md:hidden">
        <div className="relative col-start-1 row-start-1">
          <Image
            src={`${IMG_BASE}/${SLIDES[0]}-mobile.png`}
            alt=""
            width={800}
            height={1000}
            sizes="100vw"
            quality={HERO_QUALITY}
            priority
            fetchPriority="high"
            className="h-auto w-full"
          />
          {SLIDES.map((slug, i) =>
            i === 0 || !warm ? null : (
              <Image
                key={slug}
                src={`${IMG_BASE}/${slug}-mobile.png`}
                alt=""
                width={800}
                height={1000}
                sizes="100vw"
                quality={HERO_QUALITY}
                className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ${
                  i === index ? "opacity-100" : "opacity-0"
                }`}
              />
            ),
          )}
          <div className={`absolute inset-0 ${SCRIM}`} />
        </div>
        {/* z-10 because the scrim is an absolutely positioned layer inside the
            sibling cell: without it the scrim paints over the copy and the
            headline disappears, which is exactly what happened when the slides
            came back. */}
        <div className="relative z-10 col-start-1 row-start-1 self-end px-4 pb-5 pt-24">
          <HeroCopy />
        </div>
      </div>

      {/* Desktop: the wide crop with the same copy over it. */}
      <div className="relative hidden aspect-[12/5] md:block">
        <Image
          src={`${IMG_BASE}/${SLIDES[0]}-desktop.png`}
          alt=""
          fill
          sizes="100vw"
          quality={HERO_QUALITY}
          priority
          fetchPriority="high"
          className="object-cover"
        />
        {SLIDES.map((slug, i) =>
          i === 0 || !warm ? null : (
            <Image
              key={slug}
              src={`${IMG_BASE}/${slug}-desktop.png`}
              alt=""
              fill
              sizes="100vw"
              quality={HERO_QUALITY}
              className={`object-cover transition-opacity duration-700 ${
                i === index ? "opacity-100" : "opacity-0"
              }`}
            />
          ),
        )}
        <div className="absolute inset-0 bg-gradient-to-r from-brand-950/92 via-brand-950/72 to-brand-950/25" />
        <div className="absolute inset-0 flex items-center">
          <div className="mx-auto w-full max-w-7xl px-4">
            <HeroCopy />
          </div>
        </div>
      </div>

      {/* Dots: real buttons, keyboard reachable, French labels. The button is a
          24x24 target with the dot drawn inside it, because an 8px dot is below
          the minimum touch target and fails the accessibility audit. */}
      <div className="absolute inset-x-0 bottom-1 flex justify-center">
        {SLIDES.map((slug, i) => (
          <button
            key={slug}
            type="button"
            onClick={() => setIndex(i)}
            aria-label={t.home.slideLabel(i + 1, SLIDES.length)}
            aria-current={i === index}
            className="flex h-6 w-6 items-center justify-center"
          >
            <span
              className={`h-2 rounded-full transition-all duration-300 ${
                i === index ? "w-6 bg-white" : "w-2 bg-white/60 hover:bg-white/90"
              }`}
            />
          </button>
        ))}
      </div>
    </section>
  );
}
