"use client";

import Script from "next/script";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { GA_MEASUREMENT_ID } from "@/lib/analytics";

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

/**
 * The Google Analytics tag, loaded late and counted by hand.
 *
 * Late because the page comes first: `afterInteractive` lets the browser paint
 * and hydrate before the tag is fetched, so the measurement script cannot hold
 * up the store. It is the only third-party request on the site.
 *
 * Counted by hand because this is the App Router: moving from one page to the
 * next never reloads the document, so the tag's own automatic page view would
 * fire once per visit and miss every navigation after it. `send_page_view` is
 * off and the effect below sends the view for the path that is actually
 * showing - once on arrival, then once per change of path. The query string is
 * left out so a filtered product list is one page, not one page per filter.
 *
 * The stub is a plain inline script rather than another `next/script`, because
 * it has to exist before the first page view is sent: it defines `window.gtag`
 * during parse, and the tag itself arrives later and drains the queue. With
 * JavaScript off nothing here runs, the <noscript> fallback in SiteShell still
 * reveals the streamed content, and no analytics request is made.
 */
export function GoogleAnalytics() {
  const pathname = usePathname();

  useEffect(() => {
    const path = pathname || "/";
    // Same shape as the snippet Google ships: before gtag.js arrives the call
    // waits in dataLayer, and the tag processes it on load.
    const send =
      window.gtag ??
      ((...args: unknown[]) => {
        window.dataLayer = window.dataLayer || [];
        window.dataLayer.push(args);
      });
    send("event", "page_view", {
      page_path: path,
      page_location: window.location.origin + path,
      page_title: document.title,
    });
  }, [pathname]);

  if (!GA_MEASUREMENT_ID) return null;

  return (
    <>
      <script
        dangerouslySetInnerHTML={{
          __html: `window.dataLayer=window.dataLayer||[];window.gtag=window.gtag||function(){window.dataLayer.push(arguments);};window.gtag("js",new Date());window.gtag("config","${GA_MEASUREMENT_ID}",{send_page_view:false});`,
        }}
      />
      <Script
        id="ga4-loader"
        src={`https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`}
        strategy="afterInteractive"
      />
    </>
  );
}
