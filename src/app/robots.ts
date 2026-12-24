import type { MetadataRoute } from "next";
import { appBaseUrl } from "@/lib/site-url";

/**
 * Crawl rules for the public storefront.
 *
 * Everything a buyer can browse is allowed. What is closed is what belongs to a
 * signed-in person or to an order in flight: those pages either need a session,
 * are keyed by an unguessable token, or both, and letting them into the index
 * only produces soft 404s and leaked order links.
 */
export default function robots(): MetadataRoute.Robots {
  const base = appBaseUrl();
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/api/",
          "/admin",
          "/dashboard",
          "/livreur",
          "/account",
          "/cart",
          "/checkout",
          "/order/",
          "/login",
          "/register",
          "/verify-email",
        ],
      },
    ],
    sitemap: `${base}/sitemap.xml`,
    host: base,
  };
}
