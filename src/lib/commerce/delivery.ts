/**
 * The one rule for what delivery costs the buyer.
 *
 * Every surface that shows or charges a total calls this module: the cart, the
 * checkout summary, the single-product "Buy now" checkout, the order rows, the
 * confirmation email and the product page. Nothing else may decide a delivery
 * amount, so the number a buyer sees and the number the order stores cannot
 * drift apart.
 *
 * It is configuration, not a constant. The store ships through a cash-on-delivery
 * fulfilment house whose rate is part of a commercial agreement, so the figures
 * live in the environment and can change without a code edit:
 *
 *   DELIVERY_MODE=included   delivery is already inside the displayed price, so
 *                            the buyer is charged nothing extra at checkout
 *                            (the default, and what the COD fulfilment model
 *                            means: the fee is deducted from the cash collected)
 *   DELIVERY_MODE=charged    delivery is added on top of the items
 *   DELIVERY_FEE_MAD=35      the fee, used only when charged
 *   DELIVERY_FREE_ABOVE_MAD=500
 *                            optional threshold, used only when charged
 *
 * Customer-facing copy must not promise a figure: when the mode is "included"
 * the page says delivery is included, and it shows a fee only when the rule
 * actually charges one.
 */
import {
  DEFAULT_CURRENCY,
  formatMinorUnits,
  parseDecimalToMinorUnits,
} from "@/lib/domain/money";
import { numberLocale, type Locale } from "@/lib/i18n";

export type DeliveryMode = "included" | "charged";

export interface DeliveryConfig {
  mode: DeliveryMode;
  /** Fee in minor units, used only when `mode` is "charged". */
  feeMinor: number;
  /** Subtotal (minor units) at or above which delivery is free, or null. */
  freeAboveMinor: number | null;
  currency: string;
}

export const DEFAULT_DELIVERY_CONFIG: DeliveryConfig = {
  mode: "included",
  feeMinor: 0,
  freeAboveMinor: null,
  currency: DEFAULT_CURRENCY,
};

function readAmountMinor(name: string): number | null {
  const raw = process.env[name]?.trim();
  if (!raw) return null;
  try {
    return parseDecimalToMinorUnits(raw, DEFAULT_CURRENCY);
  } catch {
    // A malformed amount must not take the storefront down; it reads as unset.
    return null;
  }
}

/** Read the delivery rule from the environment, falling back to "included". */
export function getDeliveryConfig(): DeliveryConfig {
  const mode: DeliveryMode =
    (process.env.DELIVERY_MODE ?? "").trim().toLowerCase() === "charged"
      ? "charged"
      : "included";
  const configuredFee = readAmountMinor("DELIVERY_FEE_MAD") ?? 0;
  const configuredThreshold = readAmountMinor("DELIVERY_FREE_ABOVE_MAD");

  return {
    mode,
    feeMinor: mode === "charged" ? Math.max(0, configuredFee) : 0,
    freeAboveMinor:
      mode === "charged" && configuredThreshold != null && configuredThreshold > 0
        ? configuredThreshold
        : null,
    currency: DEFAULT_CURRENCY,
  };
}

/** True only when the rule actually adds money to the buyer's total. */
export function deliveryIsCharged(config: DeliveryConfig): boolean {
  return config.mode === "charged" && config.feeMinor > 0;
}

/**
 * The delivery fee for an order whose goods come to `subtotalMinor`.
 *
 * The threshold applies to the goods subtotal, never to a total that already
 * contains delivery, so a cart that only reaches the threshold after the fee is
 * added does not become free.
 */
export function resolveDeliveryFeeMinor(
  subtotalMinor: number,
  config: DeliveryConfig = getDeliveryConfig(),
): number {
  if (!Number.isFinite(subtotalMinor) || subtotalMinor <= 0) return 0;
  if (!deliveryIsCharged(config)) return 0;
  if (config.freeAboveMinor != null && subtotalMinor >= config.freeAboveMinor) {
    return 0;
  }
  return config.feeMinor;
}

export interface OrderTotals {
  subtotalMinor: number;
  deliveryFeeMinor: number;
  totalMinor: number;
}

/** Subtotal, delivery and total for one order, from the single rule. */
export function resolveOrderTotals(
  subtotalMinor: number,
  config: DeliveryConfig = getDeliveryConfig(),
): OrderTotals {
  const deliveryFeeMinor = resolveDeliveryFeeMinor(subtotalMinor, config);
  return {
    subtotalMinor,
    deliveryFeeMinor,
    totalMinor: subtotalMinor + deliveryFeeMinor,
  };
}

/**
 * How much more the buyer must spend to reach free delivery, or null when the
 * rule charges nothing or has no threshold.
 */
export function amountUntilFreeDeliveryMinor(
  subtotalMinor: number,
  config: DeliveryConfig = getDeliveryConfig(),
): number | null {
  if (!deliveryIsCharged(config) || config.freeAboveMinor == null) return null;
  const remaining = config.freeAboveMinor - subtotalMinor;
  return remaining > 0 ? remaining : null;
}

/**
 * What the buyer reads next to "Delivery" when no order total is on screen (a
 * product page, a product card): the amount only when the rule charges one,
 * otherwise that delivery is included. It never advertises a figure the rule
 * does not charge.
 */
export function deliveryDisplayLabel(
  locale: Locale = "fr",
  config: DeliveryConfig = getDeliveryConfig(),
): string {
  if (deliveryIsCharged(config)) {
    return formatMinorUnits(config.feeMinor, config.currency, numberLocale(locale));
  }
  return locale === "ar" ? "مشمول" : "Incluse";
}

/**
 * The customer-facing wording, derived from the same rule that charges the
 * money.
 *
 * The product card badge, the delivery page and the returns page all read from
 * here, so a sentence cannot promise something the checkout does not do. When
 * DELIVERY_MODE changes, the wording changes with it and no page needs editing.
 *
 * The pages under /delivery and /returns are written in French (the site's
 * legal copy), and the badge follows the storefront, which is French too.
 */
export interface DeliveryCopy {
  mode: DeliveryMode;
  /** Badge under the price on a product card. */
  badge: string;
  /** Delivery page: what delivery costs the buyer. */
  feeParagraph: string;
  /** Delivery page: how a cash-on-delivery order is paid. */
  paymentParagraph: string;
  /** Returns page: what a refund covers, given how delivery is priced. */
  returnParagraph: string;
}

export function deliveryCopy(
  locale: Locale = "fr",
  config: DeliveryConfig = getDeliveryConfig(),
): DeliveryCopy {
  if (locale === "ar") return deliveryCopyArabic(config);
  const paymentParagraph =
    "Vous payez la totalité du montant en espèces au moment de la remise du colis. " +
    "Aucun paiement n'est demandé à la commande et aucune carte bancaire n'est " +
    "nécessaire. Préparez le montant exact : le livreur ne dispose pas toujours de monnaie.";

  if (deliveryIsCharged(config)) {
    const fee = formatMinorUnits(config.feeMinor, config.currency);
    const threshold = config.freeAboveMinor;
    const thresholdLabel =
      threshold != null ? formatMinorUnits(threshold, config.currency) : null;
    const amount =
      thresholdLabel != null
        ? `La livraison coûte ${fee} et devient gratuite à partir de ${thresholdLabel} d'achat.`
        : `La livraison coûte ${fee}.`;

    return {
      mode: "charged",
      badge: `Livraison ${fee}`,
      feeParagraph:
        `${amount} Le montant est ajouté au récapitulatif de votre commande avant ` +
        "sa validation, et le total affiché est celui que vous réglez au livreur.",
      paymentParagraph,
      returnParagraph:
        `Les frais de livraison payés (${fee}` +
        (thresholdLabel != null ? `, ou rien au-delà de ${thresholdLabel}` : "") +
        ") ne sont remboursés que si l'article est défectueux, incomplet ou ne " +
        "correspond pas à la commande.",
    };
  }

  return {
    mode: "included",
    badge: "Livraison incluse",
    feeParagraph:
      "La livraison est incluse dans le prix affiché : aucun frais de livraison " +
      "n'est ajouté au moment du paiement. Le total affiché avant la validation de " +
      "la commande est exactement ce que vous réglez au livreur.",
    paymentParagraph,
    returnParagraph:
      "La livraison est comprise dans le prix de l'article : elle ne fait pas " +
      "l'objet d'un montant séparé au moment du paiement, et le remboursement d'un " +
      "article retourné porte sur le prix payé.",
  };
}

/**
 * The same four sentences, in Arabic.
 *
 * Kept beside the French ones rather than in the dictionary because they are
 * derived from the delivery rule, not labels: the amount in them is read from
 * the same configuration the checkout charges.
 */
function deliveryCopyArabic(config: DeliveryConfig): DeliveryCopy {
  const paymentParagraph =
    "تدفع المبلغ كاملاً نقداً عند تسليم الطلب. لا يُطلب أي دفع عند الطلب ولا حاجة " +
    "إلى بطاقة بنكية. جهّز المبلغ بالضبط: عامل التوصيل لا يتوفر دائماً على فكّة.";

  if (deliveryIsCharged(config)) {
    const fee = formatMinorUnits(config.feeMinor, config.currency, "ar-MA");
    const threshold = config.freeAboveMinor;
    const thresholdLabel =
      threshold != null ? formatMinorUnits(threshold, config.currency, "ar-MA") : null;
    const amount =
      thresholdLabel != null
        ? `التوصيل بـ ${fee} ويصبح مجانياً ابتداءً من ${thresholdLabel} من المشتريات.`
        : `التوصيل بـ ${fee}.`;

    return {
      mode: "charged",
      badge: `التوصيل ${fee}`,
      feeParagraph:
        `${amount} يُضاف المبلغ إلى ملخّص طلبك قبل تأكيده، والمجموع المعروض هو ` +
        "ما تدفعه لعامل التوصيل.",
      paymentParagraph,
      returnParagraph:
        `مصاريف التوصيل المدفوعة (${fee}` +
        (thresholdLabel != null ? `، أو لا شيء فوق ${thresholdLabel}` : "") +
        ") لا تُسترد إلا إذا كان المنتج معيباً أو ناقصاً أو لا يطابق الطلب.",
    };
  }

  return {
    mode: "included",
    badge: "التوصيل مشمول",
    feeParagraph:
      "التوصيل مشمول في السعر المعروض: لا تُضاف أي مصاريف توصيل عند الدفع. " +
      "المجموع المعروض قبل تأكيد الطلب هو بالضبط ما تدفعه لعامل التوصيل.",
    paymentParagraph,
    returnParagraph:
      "التوصيل مشمول في سعر المنتج: لا يُحتسب مبلغ منفصل عند الدفع، ويشمل " +
      "استرداد المنتج المُرجَع السعر المدفوع.",
  };
}
