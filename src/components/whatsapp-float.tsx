"use client";

import { usePathname } from "next/navigation";
import { IconWhatsapp } from "@/components/icons";
import { useT } from "@/components/locale-provider";
import { whatsappLink, WHATSAPP_LINK_ATTRS } from "@/lib/commerce/whatsapp";

/**
 * The WhatsApp button that follows a phone visitor around.
 *
 * Phones only: on a desktop the header entry is always in reach and a floating
 * button would just sit on top of the page. It is hidden on a product page,
 * where the same question already has its own button right under the price -
 * a floating circle there would cover the add-to-cart on a small screen.
 */
export function WhatsAppFloat() {
  const t = useT();
  const pathname = usePathname();
  // /products/<slug> is a product page; /products alone is the catalogue.
  const onProductPage = /^\/(ar\/)?products\/[^/]+$/.test(pathname ?? "");
  if (onProductPage) return null;

  return (
    <a
      href={whatsappLink(t.whatsapp.shopMessage)}
      {...WHATSAPP_LINK_ATTRS}
      aria-label={t.whatsapp.floatAria}
      className="fixed bottom-4 end-4 z-40 inline-flex h-12 w-12 items-center justify-center rounded-full bg-brand-700 text-white shadow-lg transition-transform duration-150 ease-out-quad active:scale-95 md:hidden"
    >
      <IconWhatsapp className="h-6 w-6" />
    </a>
  );
}
