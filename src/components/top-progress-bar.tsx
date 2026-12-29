"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { Spinner } from "@/components/spinner";
import { useT } from "@/components/locale-provider";

/**
 * Navigation feedback, on the store's own "S".
 *
 * The previous version started the bar when the route had already changed,
 * which is exactly too late: on a weak connection the buyer taps a product and
 * nothing at all happens for two seconds, so the shop reads as broken. This one
 * starts on the tap itself, whether that is a click on an internal link, a
 * back/forward, or a `router.push` that calls `startNavigation()`, and finishes
 * when the new route
 * is on screen.
 *
 * Two pieces, one language:
 *  - a hairline bar across the top, the way every large shop signals "the page
 *    is coming";
 *  - a small pill with the same S spinner the buttons use, so the mark the
 *    buyer sees on a slow action is the mark they see on a slow page.
 *
 * The bar never lies: if a navigation is abandoned (a click that opens nothing),
 * the watchdog clears it after twenty seconds instead of leaving it crawling.
 */

const NAV_START_EVENT = "sallatix:nav-start";
const WATCHDOG_MS = 20000;
/** How long a wait has to be before it is worth a spinner rather than a bar. */
const PILL_DELAY_MS = 450;

/** Ask the progress bar to show, for a navigation the router starts in code. */
export function startNavigation(): void {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(NAV_START_EVENT));
}

export function TopProgressBar() {
  const t = useT();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [width, setWidth] = useState(0);
  const [visible, setVisible] = useState(false);
  // The bar answers the tap; the pill only appears if the wait is real. A
  // language switch that lands in 300ms should show no spinner at all, and a
  // page that takes two seconds still gets one.
  const [pillVisible, setPillVisible] = useState(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const firstRender = useRef(true);

  const clearTimers = useCallback(() => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  }, []);

  const start = useCallback(() => {
    clearTimers();
    setVisible(true);
    setPillVisible(false);
    setWidth(12);
    timers.current.push(setTimeout(() => setPillVisible(true), PILL_DELAY_MS));
    timers.current.push(setTimeout(() => setWidth(55), 140));
    timers.current.push(setTimeout(() => setWidth(85), 700));
    timers.current.push(
      setTimeout(() => {
        setVisible(false);
        setPillVisible(false);
        setWidth(0);
      }, WATCHDOG_MS),
    );
  }, [clearTimers]);

  const finish = useCallback(() => {
    clearTimers();
    setWidth(100);
    timers.current.push(
      setTimeout(() => {
        setVisible(false);
        setPillVisible(false);
        setWidth(0);
      }, 220),
    );
  }, [clearTimers]);

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }
      const target = event.target as Element | null;
      const anchor = target?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!anchor) return;
      const raw = anchor.getAttribute("href") ?? "";
      if (!raw || raw.startsWith("#") || /^(mailto:|tel:|javascript:)/i.test(raw)) return;
      if (anchor.target && anchor.target !== "_self") return;
      if (anchor.hasAttribute("download")) return;
      let url: URL;
      try {
        url = new URL(raw, window.location.href);
      } catch {
        return;
      }
      if (url.origin !== window.location.origin) return;
      // A link to the page already on screen changes nothing: no bar.
      if (url.pathname === window.location.pathname && url.search === window.location.search) {
        return;
      }
      start();
    };

    document.addEventListener("click", onClick, true);
    window.addEventListener("popstate", start);
    window.addEventListener(NAV_START_EVENT, start);
    return () => {
      document.removeEventListener("click", onClick, true);
      window.removeEventListener("popstate", start);
      window.removeEventListener(NAV_START_EVENT, start);
    };
  }, [start]);

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    finish();
  }, [pathname, searchParams, finish]);

  useEffect(() => clearTimers, [clearTimers]);

  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-[100]" aria-hidden={!visible}>
      <div className="h-0.5 w-full">
        <div
          className="h-full bg-brand-600 transition-[width,opacity] duration-200 ease-out"
          style={{ width: `${width}%`, opacity: visible ? 1 : 0 }}
        />
      </div>
      {visible && pillVisible ? (
        <div
          role="status"
          aria-live="polite"
          /* Below the header, not over it: on a 390px screen the pill sat on top
             of the logo and the language switch, which is the one part of the
             chrome a buyer is still reading while the next page comes. */
          className="mx-auto mt-[68px] flex w-fit items-center gap-1.5 rounded-full border border-brand-100 bg-surface/95 px-2.5 py-1 shadow-card backdrop-blur-sm"
        >
          <Spinner className="h-3.5 w-3.5 text-brand-600" />
          <span className="text-meta font-medium text-brand-800">{t.common.loading}</span>
        </div>
      ) : null}
    </div>
  );
}
