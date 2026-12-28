/**
 * WhatsApp, the way the shop answers questions before an order.
 *
 * The number is the support line already printed in the footer: one number, so a
 * buyer who calls and a buyer who writes reach the same person. The message is
 * prefilled with the product and its price, so the shop knows what the question
 * is about before the customer types a word.
 */
export const WHATSAPP_NUMBER = "212716481333";

/** A wa.me link that opens the app with the message already in the box. */
export function whatsappLink(text: string): string {
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
}

/** The attributes every WhatsApp link carries: nothing for SEO, opens the app. */
export const WHATSAPP_LINK_ATTRS = {
  target: "_blank",
  rel: "nofollow noopener",
} as const;
