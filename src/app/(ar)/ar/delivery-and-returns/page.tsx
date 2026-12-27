import { permanentRedirect } from "next/navigation";

/**
 * The old combined page, in Arabic. It lands on the delivery terms, which is
 * where the French one goes, and it keeps the visitor in Arabic.
 */
export default function ArabicDeliveryAndReturnsPage(): never {
  permanentRedirect("/ar/delivery");
}
