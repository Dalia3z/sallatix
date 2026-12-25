"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { t } from "@/lib/i18n";

/**
 * Homepage hero: three photos, each with its own line of copy.
 *
 * Aissa wants the photos to read as photos, so there is no colour wash over
 * them. Legibility comes from three things instead: the copy sits over the
 * darker lower part of each shot, the headline and subtitle carry a text shadow,
 * and a light gradient runs up from the very bottom behind the buttons only.
 * The worst-case contrast behind each slide's headline is measured, not assumed.
 *
 * Cost control, because the first slide is the LCP element on a phone:
 *  - slide one is the only hero image in the server HTML and the only one
 *    preloaded; the other two mount 2.5s later, once LCP has been recorded;
 *  - slide one stays in normal flow at its own aspect ratio, so the space is
 *    reserved before anything loads and the others can only overlay it: the row
 *    never changes height, so CLS stays at zero;
 *  - the copy sits in the same grid cell as the photos, bottom-aligned, above
 *    the gradient in the stacking order.
 *
 * Motion: 6.5s per slide, paused on hover and while the tab is hidden, and no
 * auto-rotation at all when the reader has asked for reduced motion. The dots
 * are real 24x24 buttons, keyboard reachable, labelled in French.
 */
const IMG_BASE = "https://pub-d1b8352f0d05427888cd891ad28745e4.r2.dev/hero";
const HERO_QUALITY = 60;
const ROTATE_MS = 6500;
const WARM_DELAY_MS = 2500;

const SLIDES = [
  { slug: "moroccan-marketplace", ...t.home.heroSlides[0]! },
  { slug: "new-drops", ...t.home.heroSlides[1]! },
  { slug: "deals", ...t.home.heroSlides[2]! },
] as const;

const SHADOW =
  "[text-shadow:0_1px_2px_rgba(7,37,31,0.85),0_2px_14px_rgba(7,37,31,0.65)]";

function HeroCopy({ slide }: { slide: (typeof SLIDES)[number] }) {
  return (
    <div className="max-w-xl">
      <p
        className={`text-[10px] font-semibold uppercase tracking-[0.18em] text-accent-400 sm:text-xs ${SHADOW}`}
      >
        {slide.eyebrow}
      </p>
      <h1
        className={`mt-2 text-[22px] font-bold leading-[1.15] tracking-tight text-white sm:text-4xl lg:text-[44px] ${SHADOW}`}
      >
        {slide.title}
      </h1>
      <p
        className={`mt-2 max-w-md text-[13px] leading-relaxed text-white/95 sm:mt-3 sm:text-base ${SHADOW}`}
      >
        {slide.subtitle}
      </p>
      {/* One row: primary left, secondary right, equal halves, no wrap. At 390px
          each gets 175px, which fits both labels at the body size. */}
      <div className="mt-4 grid grid-cols-2 gap-2 sm:mt-6 sm:flex sm:flex-wrap sm:items-center sm:gap-3">
        <Link
          href="/products"
          className="flex h-11 items-center justify-center whitespace-nowrap rounded-lg bg-brand-600 px-3 text-sm font-semibold text-white transition-colors hover:bg-brand-500 sm:h-auto sm:px-6 sm:py-3"
        >
          {t.home.heroPrimary}
        </Link>
        <Link
          href="/categories"
          className="flex h-11 items-center justify-center whitespace-nowrap rounded-lg border border-white/40 bg-brand-950/25 px-3 text-sm font-medium text-white transition-colors hover:bg-brand-950/40 sm:h-auto sm:px-6 sm:py-3"
        >
          {t.home.heroSecondary}
        </Link>
      </div>
    </div>
  );
}

/**
 * Bottom-only scrim, and why it is not "very light": the copy sits over white
 * shopping bags and bright sky in the market shot, and white text over those
 * pixels measures about 1.2:1. Reaching 4.5:1 behind the text needs that area
 * around 80% dark. So the ramp is opaque at the bottom edge, still about 0.86 a
 * third of the way up, and gone by 60%: the top half of every photo is untouched,
 * which is the part Aissa was reacting to.
 */
const BOTTOM_GRADIENT =
  "bg-[linear-gradient(to_top,rgba(7,37,31,0.96)_0%,rgba(7,37,31,0.93)_16%,rgba(7,37,31,0.86)_28%,rgba(7,37,31,0.62)_40%,rgba(7,37,31,0.24)_50%,transparent_60%)]";

/**
 * Desktop has a wide, short hero, so the copy occupies the left third rather
 * than a bottom strip: the scrim runs left to right instead, which keeps the
 * right two thirds of the photo clean. Same arithmetic: the copy area needs to
 * be about 85% dark for white text to pass over a bright sky.
 */
const LEFT_GRADIENT =
  "bg-[linear-gradient(to_right,rgba(7,37,31,0.97)_0%,rgba(7,37,31,0.93)_34%,rgba(7,37,31,0.66)_48%,rgba(7,37,31,0.24)_58%,transparent_66%)]";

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

  const active = SLIDES[index] ?? SLIDES[0]!;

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
            src={`${IMG_BASE}/${SLIDES[0].slug}-mobile.png`}
            alt=""
            width={800}
            height={1000}
            sizes="100vw"
            quality={HERO_QUALITY}
            priority
            fetchPriority="high"
            className="h-auto w-full"
          />
          {SLIDES.map((slide, i) =>
            i === 0 || !warm ? null : (
              <Image
                key={slide.slug}
                src={`${IMG_BASE}/${slide.slug}-mobile.png`}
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
          <div className={`absolute inset-0 ${BOTTOM_GRADIENT}`} />
        </div>
        <div className="relative z-10 col-start-1 row-start-1 self-end px-4 pb-6 pt-24">
          <HeroCopy slide={active} />
        </div>
      </div>

      {/* Desktop: the wide crop with the same copy over it. */}
      <div className="relative hidden aspect-[12/5] md:block">
        <Image
          src={`${IMG_BASE}/${SLIDES[0].slug}-desktop.png`}
          alt=""
          fill
          sizes="100vw"
          quality={HERO_QUALITY}
          priority
          fetchPriority="high"
          className="object-cover"
        />
        {SLIDES.map((slide, i) =>
          i === 0 || !warm ? null : (
            <Image
              key={slide.slug}
              src={`${IMG_BASE}/${slide.slug}-desktop.png`}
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
        <div className={`absolute inset-0 ${LEFT_GRADIENT}`} />
        {/* Bottom-aligned on desktop too, so the copy sits inside the scrim and
            keeps its contrast; centred copy sat over bright sky at about 1.0:1. */}
        <div className="absolute inset-0 flex items-end pb-12">
          <div className="mx-auto w-full max-w-7xl px-4">
            <HeroCopy slide={active} />
          </div>
        </div>
      </div>

      {/* Dots: real buttons, keyboard reachable, French labels. The button is a
          24x24 target with the dot drawn inside it. */}
      <div className="absolute inset-x-0 bottom-1 flex justify-center">
        {SLIDES.map((slide, i) => (
          <button
            key={slide.slug}
            type="button"
            onClick={() => setIndex(i)}
            aria-label={t.home.slideLabel(i + 1, SLIDES.length)}
            aria-current={i === index}
            className="flex h-6 w-6 items-center justify-center"
          >
            <span
              className={`h-2 rounded-full transition-all duration-300 ${
                i === index ? "w-6 bg-white" : "w-2 bg-white/70 hover:bg-white"
              }`}
            />
          </button>
        ))}
      </div>
    </section>
  );
}
