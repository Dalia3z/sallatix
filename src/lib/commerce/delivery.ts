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
  config: DeliveryConfig = getDeliveryConfig(),
): string {
  return deliveryIsCharged(config)
    ? formatMinorUnits(config.feeMinor, config.currency)
    : "Included";
}
