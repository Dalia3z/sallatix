"use client";

import Image from "next/image";
import { Link } from "@/components/locale-link";
import { useEffect, useState } from "react";
import { IconArrowRight, IconCash, IconReturn, IconTruck } from "@/components/icons";
import { useLocale, useT } from "@/components/locale-provider";

/**
 * The homepage hero.
 *
 * The photos still rotate and the copy is still the shop's own, but the
 * composition is built the other way round from a template: the words sit on
 * the paper, the photo sits beside them, and no gradient is used to make white
 * text survive over a bright picture. That is why the copy is legible at every
 * size without a scrim, and why the photo is not dimmed: a shop that sells
 * things should show them at full strength.
 *
 * On a phone the photo comes first (it is the largest thing and the LCP
 * element), then the words underneath it. From md the photo is pinned to the
 * right edge of the window while the words stay in the container, which is what
 * makes the page feel wider than the column it is built on.
 *
 * Cost control, unchanged in spirit from the previous version:
 *  - one hero image is priority and preloaded; the other two mount after LCP;
 *  - the desktop crop is lazy, so a phone never downloads it;
 *  - the phone photo is in flow at a fixed 4:5 ratio and the desktop photo is
 *    absolutely positioned, so nothing moves when they load: CLS 0.
 */
const IMG_BASE = "https://pub-d1b8352f0d05427888cd891ad28745e4.r2.dev/hero";
const HERO_QUALITY = 60;
const ROTATE_MS = 6500;
const WARM_DELAY_MS = 2500;

export function HomeHero() {
  const t = useT();
  const locale = useLocale();
  // Built from the dictionary of the page's language, so the hero speaks the
  // same language as the rest of the page.
  const SLIDES = [
    { slug: "moroccan-marketplace", ...t.home.heroSlides[0]! },
    { slug: "new-drops", ...t.home.heroSlides[1]! },
    { slug: "deals", ...t.home.heroSlides[2]! },
  ] as const;
  const TRUST = [
    { Icon: IconCash, label: t.home.promises[1]!.title },
    { Icon: IconTruck, label: t.home.promises[0]!.title },
    { Icon: IconReturn, label: t.home.promises[2]!.title },
  ];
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
      className="relative bg-surface"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {/* The desktop crop is lazy so a phone never downloads it, but that also
          means the first desktop paint waits for the image optimiser to build
          it. This preload is scoped to the desktop breakpoint, so each viewport
          asks for exactly one hero photo, and it starts before the carousel's
          own script runs. */}
      <link
        rel="preload"
        as="image"
        media="(min-width: 768px)"
        href={`/_next/image?url=${encodeURIComponent(`${IMG_BASE}/${SLIDES[0].slug}-desktop.png`)}&w=1080&q=${HERO_QUALITY}`}
      />

      {/* ---- the photo ---- */}
      {/* Pinned to the inline end, so in Arabic the photo sits on the left and
          the words get the same clearance on the right that French gets on the
          left. `right-0` here put the photo under the Arabic headline. */}
      <div className="relative md:absolute md:inset-y-0 md:end-0 md:w-[52vw] lg:w-[54vw]">
        {/* Phone: one 4:5 frame, the rest cross-fade inside it. */}
        <div className="relative md:hidden">
          <div className="relative aspect-[4/5] w-full overflow-hidden bg-surface">
            <Image
              src={`${IMG_BASE}/${SLIDES[0].slug}-mobile.png`}
              alt=""
              width={800}
              height={1000}
              sizes="100vw"
              quality={HERO_QUALITY}
              priority
              fetchPriority="high"
              className="h-full w-full object-cover"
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
                  loading="lazy"
                  className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ease-out-soft ${
                    i === index ? "opacity-100" : "opacity-0"
                  }`}
                />
              ),
            )}
          </div>
        </div>

        {/* Desktop: the wide crop, bled to the right edge of the window. */}
        <div className="relative hidden h-full overflow-hidden bg-surface md:block md:rounded-s-lg">
          <Image
            src={`${IMG_BASE}/${SLIDES[0].slug}-desktop.png`}
            alt=""
            fill
            sizes="(min-width: 768px) 54vw, 100vw"
            quality={HERO_QUALITY}
            loading="lazy"
            className="object-cover"
          />
          {SLIDES.map((slide, i) =>
            i === 0 || !warm ? null : (
              <Image
                key={slide.slug}
                src={`${IMG_BASE}/${slide.slug}-desktop.png`}
                alt=""
                fill
                sizes="(min-width: 768px) 54vw, 100vw"
                quality={HERO_QUALITY}
                loading="lazy"
                className={`object-cover transition-opacity duration-700 ease-out-soft ${
                  i === index ? "opacity-100" : "opacity-0"
                }`}
              />
            ),
          )}
        </div>
      </div>

      {/* ---- the words ---- */}
      <div className="relative mx-auto max-w-[1320px] px-4 md:px-6 lg:px-10">
        <div className="py-8 md:max-w-[46%] md:pe-6 md:py-16 lg:pe-8 lg:py-20" dir={locale === "ar" ? "rtl" : "ltr"}>
          <div className="flex items-center justify-between gap-4">
            <p className="text-meta font-semibold uppercase tracking-[0.14em] text-brand-700">
              {active.eyebrow}
            </p>
            <div className="flex items-center">
              {SLIDES.map((slide, i) => (
                <button
                  key={slide.slug}
                  type="button"
                  onClick={() => setIndex(i)}
                  aria-label={t.home.slideLabel(i + 1, SLIDES.length)}
                  aria-current={i === index}
                  className="group flex h-11 w-8 items-center justify-center"
                >
                  <span
                    className={`h-[3px] rounded-full transition-all duration-300 ease-out-quad ${
                      i === index
                        ? "w-7 bg-ink"
                        : "w-3.5 bg-sand-300 group-hover:bg-sand-400"
                    }`}
                  />
                </button>
              ))}
            </div>
          </div>

          <div key={index} className="animate-[hero-in_260ms_ease-out]">
            <h1 className="mt-3 text-balance font-display text-display font-bold tracking-[-0.02em] text-ink">
              {active.title}
            </h1>
            <p className="mt-3 max-w-[40ch] text-body text-sand-700 md:text-lead">
              {active.subtitle}
            </p>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3 md:mt-8">
            <Link
              href="/products"
              className="inline-flex h-12 items-center justify-center rounded-sm bg-clay-600 px-6 text-body font-semibold text-white shadow-card transition-[background-color,transform] duration-150 ease-out-quad hover:bg-clay-700 active:translate-y-px"
            >
              {t.home.heroPrimary}
            </Link>
            <Link
              href="/categories"
              className="group inline-flex items-center gap-1.5 text-body font-medium text-ink transition-colors duration-150 hover:text-brand-700"
            >
              {t.home.heroSecondary}
              <IconArrowRight className="h-4 w-4 transition-transform duration-200 ease-out-quad group-hover:translate-x-0.5" />
            </Link>
          </div>

          <ul className="mt-7 flex flex-wrap items-center gap-x-4 gap-y-2 md:mt-10">
            {TRUST.map(({ Icon, label }) => (
              <li
                key={label}
                className="inline-flex items-center gap-1.5 text-meta text-sand-600"
              >
                <Icon className="h-4 w-4 text-brand-700" />
                {label}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
