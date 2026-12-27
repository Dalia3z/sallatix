import { permanentRedirect } from "next/navigation";

/**
 * The combined "delivery and returns" page was replaced by two pages: the
 * delivery terms (/delivery) and the returns policy (/returns). Old links,
 * bookmarks and indexed URLs land on the delivery page rather than a 404.
 * The redirect is permanent (308) so search engines consolidate on /delivery, and the
 * old path stays out of the sitemap: it has no page of its own.
 */
export default function DeliveryAndReturnsPage() {
  permanentRedirect("/delivery");
}
