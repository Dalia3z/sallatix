import { redirect } from "next/navigation";

/**
 * The combined "delivery and returns" page was replaced by two pages: the
 * delivery terms (/delivery) and the returns policy (/returns). Old links,
 * bookmarks and indexed URLs land on the delivery page rather than a 404.
 */
export default function DeliveryAndReturnsPage() {
  redirect("/delivery");
}
