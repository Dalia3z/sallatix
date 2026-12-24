"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";

interface Slide {
  /** Slide slug used to build the R2 image URLs (hero/{slug}-{size}.png). */
  slug: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  cta: { label: string; href: string };
}

/**
 * Hero images live in Cloudflare R2 under:
 *   https://pub-d1b8352f0d05427888cd891ad28745e4.r2.dev/hero/{slug}-{size}.png
 * Sizes: desktop (1920x800), tablet (1536x640), mobile (800x1000).
 * Art direction picks the correct asset per breakpoint.
 */
const IMG_BASE = "https://pub-d1b8352f0d05427888cd891ad28745e4.r2.dev/hero";
const SLIDES: Slide[] = [
  {
    slug: "moroccan-marketplace",
    eyebrow: "Sallatix",
    title: "Everything you need, delivered to your door",
    subtitle: "Electronics, home, fashion and beauty. Pay cash on delivery.",
    cta: { label: "Shop now", href: "/products" },
  },
  {
    slug: "new-drops",
    eyebrow: "New arrivals",
    title: "Fresh arrivals every day",
    subtitle: "The latest additions to the catalogue, ready to ship.",
    cta: { label: "Explore", href: "/products" },
  },
  {
    slug: "deals",
    eyebrow: "Deals",
    title: "Deals you'll love",
    subtitle: "Great prices on the things you want most.",
    cta: { label: "Shop deals", href: "/products" },
  },
];

const AUTOPLAY_MS = 5000;

/**
 * The hero photo is the largest thing on the homepage, so it is the LCP element
 * on a phone. Every byte and every millisecond of delay here is an LCP byte.
 *
 * - Only the slide on screen keeps its photos in the document at first paint.
 *   All three used to be mounted at once: ~330 KB of hero photo on a phone,
 *   two thirds of it invisible, and the real LCP image queued behind it.
 * - The other two slides mount a couple of seconds later, once LCP has been
 *   recorded and well before the first autoplay tick needs them.
 * - Each art-directed variant declares the width it is actually displayed at,
 *   so a phone never pulls a desktop crop and the desktop preload resolves to
 *   nothing on a small screen.
 * - Quality 60 is invisible at these sizes and roughly a third lighter.
 */
const WARM_DELAY_MS = 2500;
const HERO_QUALITY = 60;

export function HeroSlider() {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [warm, setWarm] = useState(false);
  const touchStartX = useRef<number | null>(null);

  useEffect(() => {
    const id = setTimeout(() => setWarm(true), WARM_DELAY_MS);
    return () => clearTimeout(id);
  }, []);

  const go = useCallback((i: number) => {
    setIndex((i + SLIDES.length) % SLIDES.length);
  }, []);

  useEffect(() => {
    if (paused) return;
    const id = setTimeout(() => {
      setIndex((i) => (i + 1) % SLIDES.length);
    }, AUTOPLAY_MS);
    return () => clearTimeout(id);
  }, [index, paused]);

  function onTouchStart(e: React.TouchEvent): void {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  }
  function onTouchEnd(e: React.TouchEvent): void {
    if (touchStartX.current == null) return;
    const dx = (e.changedTouches[0]?.clientX ?? 0) - touchStartX.current;
    if (Math.abs(dx) > 40) go(index + (dx < 0 ? 1 : -1));
    touchStartX.current = null;
  }

  const active = SLIDES[index] ?? SLIDES[0]!;

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Featured"
      className="relative overflow-hidden border-b border-brand-100 bg-brand-950"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
    >
      {/* On a phone the old 4/5 ratio took most of the first screen, so no product
          was visible without scrolling. Shorter on small screens, unchanged from
          the tablet breakpoint up. */}
      <div className="relative aspect-[4/3] sm:aspect-[16/9] md:aspect-[12/5]">
        {SLIDES.map((slide, i) => {
          const visible = i === index;
          const mounted = visible || warm;
          return (
            <div
              key={slide.slug}
              aria-hidden={!visible}
              className={`absolute inset-0 transition-opacity duration-700 ease-out ${
                visible ? "opacity-100" : "opacity-0"
              }`}
            >
              {mounted ? (
                <>
                  <Image
                    src={`${IMG_BASE}/${slide.slug}-mobile.png`}
                    alt=""
                    fill
                    sizes="(max-width: 767px) 100vw, 1px"
                    quality={HERO_QUALITY}
                    priority={i === 0}
                    className="object-cover md:hidden"
                  />
                  <Image
                    src={`${IMG_BASE}/${slide.slug}-tablet.png`}
                    alt=""
                    fill
                    sizes="(min-width: 768px) and (max-width: 1023px) 100vw, 1px"
                    quality={HERO_QUALITY}
                    className="hidden object-cover md:block lg:hidden"
                  />
                  <Image
                    src={`${IMG_BASE}/${slide.slug}-desktop.png`}
                    alt=""
                    fill
                    sizes="(min-width: 1024px) 100vw, 1px"
                    quality={HERO_QUALITY}
                    priority={i === 0}
                    className="hidden object-cover lg:block"
                  />
                </>
              ) : null}
              <div className="absolute inset-0 bg-gradient-to-t from-brand-950/85 via-brand-950/35 to-brand-950/10" />
            </div>
          );
        })}

        {/* Active slide content */}
        <div className="absolute inset-0 flex items-end">
          <div className="mx-auto w-full max-w-7xl px-4 pb-8 sm:pb-16">
            {/* On a phone the copy sits over the brightest part of the photo
                (a teal scarf, bright shopping bags) and the subtitle was
                marginal. The text block gets its own scrim on small screens so
                it reads against whatever is behind it; from sm up the existing
                full-image gradient is enough and the scrim is switched off. */}
            <div
              key={index}
              className="max-w-xl animate-[fade-up_0.5s_ease-out] rounded-xl bg-gradient-to-t from-brand-950/90 via-brand-950/75 to-brand-950/40 p-4 sm:bg-none sm:p-0"
            >
              {/* The eyebrow used to be bare amber text over a photograph, which
                  was unreadable on a phone. Amber on a dark chip keeps the accent
                  colour and gets the contrast. */}
              <p className="inline-block rounded bg-brand-950/75 px-2 py-1 text-xs font-semibold uppercase tracking-widest text-accent-400 sm:text-sm">
                {active.eyebrow}
              </p>
              <h1 className="mt-2 text-2xl font-bold leading-tight tracking-tight text-white sm:text-4xl lg:text-5xl">
                {active.title}
              </h1>
              <p className="mt-3 text-sm text-white/80 sm:text-lg">{active.subtitle}</p>
              <Link
                href={active.cta.href}
                className="mt-5 inline-flex items-center gap-2 rounded-lg bg-brand-600 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-brand-700 sm:px-6 sm:py-3"
              >
                {active.cta.label}
                <span aria-hidden>→</span>
              </Link>
            </div>
          </div>
        </div>

        {/* Arrows (desktop) */}
        <button
          type="button"
          onClick={() => go(index - 1)}
          aria-label="Previous slide"
          className="absolute left-3 top-1/2 hidden -translate-y-1/2 rounded-full bg-white/10 p-2.5 text-white backdrop-blur transition-colors hover:bg-white/25 sm:block"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5" aria-hidden>
            <path d="M15 18l-6-6 6-6" />
          </svg>
        </button>
        <button
          type="button"
          onClick={() => go(index + 1)}
          aria-label="Next slide"
          className="absolute right-3 top-1/2 hidden -translate-y-1/2 rounded-full bg-white/10 p-2.5 text-white backdrop-blur transition-colors hover:bg-white/25 sm:block"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5" aria-hidden>
            <path d="M9 6l6 6-6 6" />
          </svg>
        </button>

        {/* Dots */}
        <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-1.5 sm:bottom-4">
          {SLIDES.map((slide, i) => (
            <button
              key={slide.slug}
              type="button"
              onClick={() => go(i)}
              aria-label={`Go to slide ${i + 1}`}
              aria-current={i === index}
              className={`h-2 rounded-full transition-all duration-300 ${
                i === index ? "w-6 bg-white" : "w-2 bg-white/50 hover:bg-white/80"
              }`}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
