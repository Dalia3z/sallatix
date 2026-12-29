"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useLocale, useT } from "@/components/locale-provider";

/**
 * The product gallery.
 *
 * What a buyer does with a product photo before deciding: they look at the
 * other angles, then they lean in. So this is one component with three states
 * and no library behind it:
 *
 *  - the strip, closed: one large photo, a thumbnail row, and a swipe on a
 *    phone to move through the set;
 *  - the lightbox: the photo at its own pixel size on a dark field, with the
 *    arrows, the counter and the thumbnails still reachable;
 *  - zoomed: click (or pinch, or the wheel) to zoom, drag to pan, and the
 *    zoomed photo never leaves the frame.
 *
 * Two decisions worth keeping:
 *
 *  - the lightbox draws the stored file itself, not a Next.js variant. The
 *    point of opening it is to see the real pixels; an optimised copy at a
 *    layout width would be the one thing standing between the buyer and that.
 *  - the swipe only counts when it is horizontal and the photo is not zoomed.
 *    A vertical drag on a phone is a scroll, and stealing it would make the
 *    page feel broken on exactly the device most buyers use.
 */

type GalleryImage = { objectKey: string; altText: string | null };

const MAX_SCALE = 4;
const SWIPE_THRESHOLD = 45;

function distance(a: { x: number; y: number }, b: { x: number; y: number }): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export function ProductGallery({
  images,
  name,
}: {
  images: GalleryImage[];
  name: string;
}) {
  const t = useT();
  const locale = useLocale();
  const rtl = locale === "ar";

  const [active, setActive] = useState(0);
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [scale, setScale] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });

  const stageRef = useRef<HTMLDivElement | null>(null);
  const closeRef = useRef<HTMLButtonElement | null>(null);
  const swipeFrom = useRef<{ x: number; y: number } | null>(null);
  const dragFrom = useRef<{ x: number; y: number; ox: number; oy: number } | null>(null);
  const pinchFrom = useRef<{ distance: number; scale: number } | null>(null);

  const count = images.length;
  const safeActive = count > 0 ? Math.min(active, count - 1) : 0;
  const current: GalleryImage | undefined = images[safeActive];

  useEffect(() => setMounted(true), []);

  const reset = useCallback(() => {
    setScale(1);
    setOffset({ x: 0, y: 0 });
  }, []);

  const step = useCallback(
    (delta: number) => {
      if (count < 2) return;
      setActive((index) => (index + delta + count) % count);
      setScale(1);
      setOffset({ x: 0, y: 0 });
    },
    [count],
  );

  const zoomBy = useCallback((delta: number) => {
    setScale((value) => {
      const next = Math.min(MAX_SCALE, Math.max(1, Number((value + delta).toFixed(2))));
      if (next === 1) setOffset({ x: 0, y: 0 });
      return next;
    });
  }, []);

  const close = useCallback(() => {
    setOpen(false);
    setScale(1);
    setOffset({ x: 0, y: 0 });
  }, []);

  // Escape closes, the arrows page through the set in reading order, +/- zoom.
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        close();
        return;
      }
      const nextKey = rtl ? "ArrowLeft" : "ArrowRight";
      const previousKey = rtl ? "ArrowRight" : "ArrowLeft";
      if (event.key === nextKey) {
        event.preventDefault();
        step(1);
      } else if (event.key === previousKey) {
        event.preventDefault();
        step(-1);
      } else if (event.key === "+" || event.key === "=") {
        event.preventDefault();
        zoomBy(0.5);
      } else if (event.key === "-" || event.key === "_") {
        event.preventDefault();
        zoomBy(-0.5);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, rtl, step, zoomBy, close]);

  // The page behind the lightbox must not scroll under it.
  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    return () => {
      document.body.style.overflow = previous;
    };
  }, [open]);

  // The wheel zooms. Registered by hand because React's onWheel is passive and
  // cannot stop the page scrolling behind the photo.
  useEffect(() => {
    const stage = stageRef.current;
    if (!open || !stage) return;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      zoomBy(event.deltaY < 0 ? 0.35 : -0.35);
    };
    stage.addEventListener("wheel", onWheel, { passive: false });
    return () => stage.removeEventListener("wheel", onWheel);
  }, [open, zoomBy]);

  // Pinch, on the same element and for the same reason.
  useEffect(() => {
    const stage = stageRef.current;
    if (!open || !stage) return;
    const onTouchStart = (event: TouchEvent) => {
      if (event.touches.length !== 2) return;
      const [a, b] = [event.touches[0], event.touches[1]];
      if (!a || !b) return;
      pinchFrom.current = {
        distance: distance({ x: a.clientX, y: a.clientY }, { x: b.clientX, y: b.clientY }),
        scale,
      };
    };
    const onTouchMove = (event: TouchEvent) => {
      const start = pinchFrom.current;
      if (!start || event.touches.length !== 2) return;
      event.preventDefault();
      const [a, b] = [event.touches[0], event.touches[1]];
      if (!a || !b) return;
      const ratio =
        distance({ x: a.clientX, y: a.clientY }, { x: b.clientX, y: b.clientY }) /
        Math.max(1, start.distance);
      const next = Math.min(MAX_SCALE, Math.max(1, Number((start.scale * ratio).toFixed(2))));
      setScale(next);
      if (next === 1) setOffset({ x: 0, y: 0 });
    };
    const onTouchEnd = () => {
      pinchFrom.current = null;
    };
    stage.addEventListener("touchstart", onTouchStart, { passive: true });
    stage.addEventListener("touchmove", onTouchMove, { passive: false });
    stage.addEventListener("touchend", onTouchEnd, { passive: true });
    stage.addEventListener("touchcancel", onTouchEnd, { passive: true });
    return () => {
      stage.removeEventListener("touchstart", onTouchStart);
      stage.removeEventListener("touchmove", onTouchMove);
      stage.removeEventListener("touchend", onTouchEnd);
      stage.removeEventListener("touchcancel", onTouchEnd);
    };
  }, [open, scale]);

  // Drag to pan, only while zoomed. Pointer events cover mouse, pen and touch.
  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (scale <= 1) return;
    dragFrom.current = { x: event.clientX, y: event.clientY, ox: offset.x, oy: offset.y };
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const start = dragFrom.current;
    if (!start) return;
    const stage = stageRef.current;
    const width = stage?.clientWidth ?? 1;
    const height = stage?.clientHeight ?? 1;
    // How far the scaled photo can travel inside the frame before its edge
    // would show. Panning past that is what makes a zoom feel broken.
    const maxX = (width * (scale - 1)) / 2;
    const maxY = (height * (scale - 1)) / 2;
    const nextX = Math.max(-maxX, Math.min(maxX, start.ox + (event.clientX - start.x)));
    const nextY = Math.max(-maxY, Math.min(maxY, start.oy + (event.clientY - start.y)));
    setOffset({ x: nextX, y: nextY });
  };

  const onPointerUp = () => {
    dragFrom.current = null;
  };

  // Swipe on the closed strip, horizontally only.
  const onSwipeStart = (event: React.TouchEvent<HTMLDivElement>) => {
    if (event.touches.length !== 1) {
      swipeFrom.current = null;
      return;
    }
    const touch = event.touches[0];
    if (!touch) return;
    swipeFrom.current = { x: touch.clientX, y: touch.clientY };
  };

  const onSwipeEnd = (event: React.TouchEvent<HTMLDivElement>) => {
    const start = swipeFrom.current;
    swipeFrom.current = null;
    if (!start || count < 2) return;
    const touch = event.changedTouches[0];
    if (!touch) return;
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    if (Math.abs(dx) < SWIPE_THRESHOLD || Math.abs(dx) < Math.abs(dy)) return;
    // In a right-to-left page the gesture follows the same reading order.
    const forward = rtl ? dx > 0 : dx < 0;
    step(forward ? 1 : -1);
  };

  if (!current) return null;

  const lightbox = mounted && open && current
    ? createPortal(
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t.product.gallery.lightboxLabel(name)}
          className="fixed inset-0 z-[120] flex flex-col bg-ink/95 backdrop-blur-sm"
        >
          <div className="flex items-center justify-between px-4 py-3 text-white">
            <span className="text-body font-medium tabular-nums">
              {t.product.gallery.counter(safeActive + 1, count)}
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => zoomBy(0.5)}
                aria-label={t.product.gallery.zoomIn}
                className="grid h-10 w-10 place-items-center rounded-full text-white/80 transition-colors duration-150 hover:bg-white/10 hover:text-white"
              >
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
                  <circle cx="11" cy="11" r="7" />
                  <path d="M16.5 16.5 21 21M11 8v6M8 11h6" strokeLinecap="round" />
                </svg>
              </button>
              <button
                type="button"
                onClick={() => zoomBy(-0.5)}
                aria-label={t.product.gallery.zoomOut}
                className="grid h-10 w-10 place-items-center rounded-full text-white/80 transition-colors duration-150 hover:bg-white/10 hover:text-white"
              >
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
                  <circle cx="11" cy="11" r="7" />
                  <path d="M16.5 16.5 21 21M8 11h6" strokeLinecap="round" />
                </svg>
              </button>
              <button
                ref={closeRef}
                type="button"
                onClick={close}
                aria-label={t.product.gallery.close}
                className="grid h-10 w-10 place-items-center rounded-full text-white/80 transition-colors duration-150 hover:bg-white/10 hover:text-white"
              >
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                  <path d="M6 6l12 12M18 6 6 18" strokeLinecap="round" />
                </svg>
              </button>
            </div>
          </div>

          <div
            ref={stageRef}
            className="relative flex-1 touch-none select-none overflow-hidden"
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
            onDoubleClick={() => (scale > 1 ? reset() : setScale(2.5))}
          >
            {/* The stored file, at its own size: the whole point of the lightbox. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={current.objectKey}
              alt={locale === "ar" ? name : (current.altText ?? name)}
              draggable={false}
              className="absolute inset-0 m-auto max-h-full max-w-full object-contain"
              style={{
                transform: `translate(${offset.x}px, ${offset.y}px) scale(${scale})`,
                transition: dragFrom.current ? "none" : "transform 150ms ease-out",
                cursor: scale > 1 ? "grab" : "zoom-in",
              }}
            />

            {count > 1 ? (
              <>
                <button
                  type="button"
                  onClick={() => step(-1)}
                  aria-label={t.product.gallery.previous}
                  className="absolute start-2 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-white/10 text-white transition-colors duration-150 hover:bg-white/20"
                >
                  <svg viewBox="0 0 24 24" className="h-6 w-6 rtl:rotate-180" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                    <path d="M15 5l-7 7 7 7" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </button>
                <button
                  type="button"
                  onClick={() => step(1)}
                  aria-label={t.product.gallery.next}
                  className="absolute end-2 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-white/10 text-white transition-colors duration-150 hover:bg-white/20"
                >
                  <svg viewBox="0 0 24 24" className="h-6 w-6 rtl:rotate-180" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                    <path d="M9 5l7 7-7 7" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </button>
              </>
            ) : null}
          </div>

          {count > 1 ? (
            <div className="flex justify-center gap-2 overflow-x-auto px-4 py-3">
              {images.map((image, index) => (
                <button
                  key={`${image.objectKey}-lightbox`}
                  type="button"
                  onClick={() => {
                    setActive(index);
                    reset();
                  }}
                  aria-label={t.product.viewImage(index + 1)}
                  aria-current={index === safeActive ? "true" : undefined}
                  className={`relative h-14 w-14 shrink-0 overflow-hidden rounded-sm border-2 transition-colors duration-150 ${
                    index === safeActive ? "border-white" : "border-white/20 hover:border-white/50"
                  }`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={image.objectKey}
                    alt=""
                    className="h-full w-full object-cover"
                    loading="lazy"
                  />
                </button>
              ))}
            </div>
          ) : null}
        </div>,
        document.body,
      )
    : null;

  return (
    <div>
      <div
        className="group relative aspect-square w-full overflow-hidden rounded-lg bg-brand-50"
        onTouchStart={onSwipeStart}
        onTouchEnd={onSwipeEnd}
      >
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label={t.product.gallery.open}
          className="absolute inset-0 z-10 cursor-zoom-in focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
        >
          <span className="sr-only">{t.product.gallery.open}</span>
        </button>
        <Image
          src={current.objectKey}
          alt={locale === "ar" ? name : (current.altText ?? name)}
          fill
          sizes="(max-width: 767px) 100vw, (max-width: 1023px) 50vw, 600px"
          quality={90}
          priority
          className="object-cover"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-2 end-2 grid h-9 w-9 place-items-center rounded-full bg-ink/55 text-white opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-within:opacity-100 md:opacity-100"
        >
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8">
            <circle cx="11" cy="11" r="7" />
            <path d="M16.5 16.5 21 21M11 8v6M8 11h6" strokeLinecap="round" />
          </svg>
        </span>
        {count > 1 ? (
          <span className="pointer-events-none absolute bottom-2 start-2 rounded-full bg-ink/55 px-2 py-1 text-meta font-medium tabular-nums text-white md:hidden">
            {t.product.gallery.counter(safeActive + 1, count)}
          </span>
        ) : null}
      </div>

      {count > 1 ? (
        <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
          {images.map((image, index) => (
            <button
              key={`${image.objectKey}-thumb`}
              type="button"
              onClick={() => setActive(index)}
              aria-label={t.product.viewImage(index + 1)}
              aria-current={index === safeActive ? "true" : undefined}
              className={`relative h-16 w-16 shrink-0 overflow-hidden rounded-lg border-2 transition-colors duration-150 ${
                index === safeActive ? "border-brand-600" : "border-transparent hover:border-brand-200"
              }`}
            >
              <Image src={image.objectKey} alt="" fill sizes="64px" className="object-cover" />
            </button>
          ))}
        </div>
      ) : null}

      {lightbox}
    </div>
  );
}
