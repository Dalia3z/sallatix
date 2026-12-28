import { getSellerIdentity } from "@/components/seller-identity";
import { appBaseUrl } from "@/lib/site-url";

/**
 * schema.org payloads for the storefront.
 *
 * Google reads three things off a product page: the product and its price and
 * availability, the trail of links back to the category, and who is selling.
 * The builders here return plain objects so a page can compose exactly the
 * graph it needs, and `<JsonLd>` serialises them without letting a product
 * name containing markup break out of the script element.
 */

export type JsonLdValue = Record<string, unknown>;

const BASE = () => appBaseUrl();

const STORE_NAME = "Sallatix";

/** The seller's published identity, the same block the footer and the CGV use. */
const SELLER = getSellerIdentity();
const STORE_DESCRIPTION =
  "Boutique en ligne marocaine : électronique, maison, mode et beauté, avec paiement à la livraison partout au Maroc.";

/** The store itself. Rendered once, in the root layout. */
export function organizationJsonLd(): JsonLdValue {
  const base = BASE();
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": `${base}/#organization`,
    name: STORE_NAME,
    url: base,
    logo: {
      "@type": "ImageObject",
      url: `${base}/icons/icon-512.png`,
      width: 512,
      height: 512,
    },
    image: `${base}/icons/icon-512.png`,
    description: STORE_DESCRIPTION,
    areaServed: { "@type": "Country", name: "MA" },
    // A buyer and a search engine both want to know who is behind the shop and
    // where it answers from: the address and the phone number the footer already
    // publishes are the same values here, from one source.
    ...(SELLER.address
      ? {
          address: {
            "@type": "PostalAddress",
            streetAddress: SELLER.address,
            addressCountry: "MA",
          },
        }
      : {}),
    ...(SELLER.phone ? { telephone: SELLER.phone } : {}),
    ...(SELLER.email ? { email: SELLER.email } : {}),
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "customer service",
      url: `${base}/contact`,
      ...(SELLER.phone ? { telephone: SELLER.phone } : {}),
      areaServed: "MA",
      availableLanguage: ["fr", "ar"],
    },
  };
}

/** The site, plus the search box the listing page already provides. */
export function websiteJsonLd(): JsonLdValue {
  const base = BASE();
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${base}/#website`,
    url: base,
    name: STORE_NAME,
    description: STORE_DESCRIPTION,
    inLanguage: "fr-MA",
    publisher: { "@id": `${base}/#organization` },
    potentialAction: {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: `${base}/products?q={search_term_string}`,
      },
      "query-input": "required name=search_term_string",
    },
  };
}

export interface ProductJsonLdInput {
  name: string;
  slug: string;
  description: string | null;
  brand: string | null;
  /** Price actually charged today, in minor units (centimes). */
  priceMinor: number;
  currency: string;
  condition: string;
  available: number;
  images: string[];
  sku: string;
  categoryName: string | null;
  categorySlug: string | null;
  reviews: Array<{ rating: number }>;
}

/** Google's condition vocabulary, not the store's enum. */
function itemCondition(condition: string): string {
  const key = condition.trim().toUpperCase();
  if (key === "USED") return "https://schema.org/UsedCondition";
  if (key === "REFURBISHED") return "https://schema.org/RefurbishedCondition";
  return "https://schema.org/NewCondition";
}

export function productJsonLd(input: ProductJsonLdInput): JsonLdValue {
  const base = BASE();
  const url = `${base}/products/${input.slug}`;
  const price = (input.priceMinor / 100).toFixed(2);

  const data: JsonLdValue = {
    "@context": "https://schema.org",
    "@type": "Product",
    "@id": `${url}#product`,
    name: input.name,
    url,
    sku: input.sku,
    ...(input.description ? { description: input.description } : {}),
    // A product with no brand of its own is sold under the shop's: Google asks
    // for a brand on every Product, and the shop is the one answerable for it.
    brand: { "@type": "Brand", name: input.brand ?? STORE_NAME },
    ...(input.images.length > 0 ? { image: input.images } : {}),
    itemCondition: itemCondition(input.condition),
    ...(input.categoryName
      ? { category: input.categoryName }
      : {}),
    offers: {
      "@type": "Offer",
      url,
      price,
      priceCurrency: input.currency || "MAD",
      availability:
        input.available > 0
          ? "https://schema.org/InStock"
          : "https://schema.org/OutOfStock",
      itemCondition: itemCondition(input.condition),
      seller: { "@id": `${base}/#organization` },
      // Cash on delivery is the only payment path the store offers.
      acceptedPaymentMethod: {
        "@type": "PaymentMethod",
        name: "Paiement à la livraison",
      },
      // Delivery is included in the displayed price, so the shipping rate is
      // zero: that is what the checkout charges, not a promise.
      shippingDetails: {
        "@type": "OfferShippingDetails",
        shippingRate: { "@type": "MonetaryAmount", value: "0", currency: input.currency || "MAD" },
        shippingDestination: { "@type": "DefinedRegion", addressCountry: "MA" },
        deliveryTime: {
          "@type": "ShippingDeliveryTime",
          handlingTime: { "@type": "QuantitativeValue", minValue: 0, maxValue: 1, unitCode: "DAY" },
          transitTime: { "@type": "QuantitativeValue", minValue: 2, maxValue: 4, unitCode: "DAY" },
        },
      },
      hasMerchantReturnPolicy: {
        "@type": "MerchantReturnPolicy",
        applicableCountry: "MA",
        returnPolicyCategory: "https://schema.org/MerchantReturnFiniteReturnWindow",
        merchantReturnDays: 7,
        returnMethod: "https://schema.org/ReturnByMail",
        returnFees: "https://schema.org/ReturnFeesCustomerResponsibility",
      },
    },
  };

  if (input.reviews.length > 0) {
    const total = input.reviews.reduce((sum, r) => sum + r.rating, 0);
    data.aggregateRating = {
      "@type": "AggregateRating",
      ratingValue: (total / input.reviews.length).toFixed(1),
      reviewCount: input.reviews.length,
      bestRating: 5,
      worstRating: 1,
    };
  }

  return data;
}

export interface BreadcrumbItem {
  name: string;
  path: string;
}

export function breadcrumbJsonLd(items: BreadcrumbItem[]): JsonLdValue {
  const base = BASE();
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: `${base}${item.path}`,
    })),
  };
}

export interface ItemListEntry {
  name: string;
  path: string;
}

/** A category or listing page as an ordered list of the products on it. */
export function itemListJsonLd(name: string, entries: ItemListEntry[]): JsonLdValue {
  const base = BASE();
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name,
    numberOfItems: entries.length,
    itemListElement: entries.map((entry, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: entry.name,
      url: `${base}${entry.path}`,
    })),
  };
}

/**
 * JSON for a <script type="application/ld+json"> element.
 *
 * JSON.stringify alone is not safe inside a script tag: a product name that
 * contains "</script>" would close the element early and put the rest of the
 * payload into the document as markup. Escaping the angle brackets keeps the
 * JSON valid and the document intact.
 */
export function serializeJsonLd(value: JsonLdValue | JsonLdValue[]): string {
  return JSON.stringify(value)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026");
}
