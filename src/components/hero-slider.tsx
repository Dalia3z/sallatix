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
    eyebrow: "Morocco's marketplace",
    title: "Shop everything, from trusted Moroccan sellers",
    subtitle: "Electronics, home, fashion, beauty and more — delivered with confidence.",
    cta: { label: "Shop now", href: "/products" },
  },
  {
    slug: "sell-with-us",
    eyebrow: "Sell with us",
    title: "Open your store and grow your business",
    subtitle: "List products in minutes and reach buyers across Morocco.",
    cta: { label: "Become a seller", href: "/register?role=seller" },
  },
  {
    slug: "deliver",
    eyebrow: "Deliver",
    title: "Deliver with the Sallatix network",
    subtitle: "Earn on every delivery and build your own schedule.",
    cta: { label: "Become a livreur", href: "/register?role=carrier_operator" },
  },
  {
    slug: "new-drops",
    eyebrow: "New drops",
    title: "Fresh arrivals every day",
    subtitle: "Discover new products from verified sellers.",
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

export function HeroSlider() {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchStartX = useRef<number | null>(null);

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
        {SLIDES.map((slide, i) => (
          <div
            key={slide.slug}
            aria-hidden={i !== index}
            className={`absolute inset-0 transition-opacity duration-700 ease-out ${
              i === index ? "opacity-100" : "opacity-0"
            }`}
          >
            <Image
              src={`${IMG_BASE}/${slide.slug}-mobile.png`}
              alt=""
              fill
              sizes="100vw"
              className="object-cover md:hidden"
            />
            <Image
              src={`${IMG_BASE}/${slide.slug}-tablet.png`}
              alt=""
              fill
              sizes="100vw"
              className="hidden object-cover md:block lg:hidden"
            />
            <Image
              src={`${IMG_BASE}/${slide.slug}-desktop.png`}
              alt=""
              fill
              priority={i === 0}
              sizes="100vw"
              className="hidden object-cover lg:block"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-brand-950/85 via-brand-950/35 to-brand-950/10" />
          </div>
        ))}

        {/* Active slide content */}
        <div className="absolute inset-0 flex items-end">
          <div className="mx-auto w-full max-w-7xl px-4 pb-8 sm:pb-16">
            <div key={index} className="max-w-xl animate-[fade-up_0.5s_ease-out]">
              <p className="text-xs font-semibold uppercase tracking-widest text-accent-400 sm:text-sm">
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

