/**
 * Exact money handling.
 *
 * All financial amounts are represented as integer minor units (e.g. cents for
 * MAD/USD/EUR). Floating-point arithmetic is never used for financial
 * calculations. Display formatting is the only place where values are rendered
 * as strings, and it is done via Intl.NumberFormat (display only).
 *
 * See docs/adr/0003-money-handling-integer-minor-units.md
 */

export type CurrencyCode = string;

/** Number of decimal places (minor-unit exponent) per currency. */
const MINOR_UNIT_EXPONENTS: Record<CurrencyCode, number> = {
  MAD: 2,
  USD: 2,
  EUR: 2,
  GBP: 2,
  AED: 2,
  SAR: 2,
  EGP: 2,
  TND: 3, // Tunisian dinar has 3 decimals
  BHD: 3,
  KWD: 3,
  JPY: 0,
  XOF: 0,
};

export const DEFAULT_CURRENCY: CurrencyCode = "MAD";

/** A monetary amount in integer minor units, bound to a currency. */
export interface Money {
  amountMinor: number;
  currency: CurrencyCode;
}

export class MoneyError extends Error {
  readonly code: string;
  constructor(code: string, message: string) {
    super(message);
    this.name = "MoneyError";
    this.code = code;
  }
}

export function getMinorUnitExponent(currency: CurrencyCode): number {
  const exp = MINOR_UNIT_EXPONENTS[currency];
  if (exp === undefined) {
    throw new MoneyError(
      "UNSUPPORTED_CURRENCY",
      `Currency "${currency}" has no configured minor-unit exponent.`,
    );
  }
  return exp;
}

const DECIMAL_PATTERN = /^[+-]?[0-9]+(\.[0-9]+)?$/;

/**
 * Parse a decimal string (e.g. "1499.99") into integer minor units without any
 * floating-point arithmetic.
 *
 * Throws MoneyError on malformed input or too many decimal places.
 */
export function parseDecimalToMinorUnits(
  value: string,
  currency: CurrencyCode = DEFAULT_CURRENCY,
): number {
  const exp = getMinorUnitExponent(currency);
  const trimmed = value.trim();

  if (!DECIMAL_PATTERN.test(trimmed)) {
    throw new MoneyError(
      "INVALID_AMOUNT",
      `Invalid monetary value: "${value}". Expected a decimal number.`,
    );
  }

  const negative = trimmed.startsWith("-");
  const unsigned = trimmed.replace(/^[+-]/, "");
  const parts = unsigned.split(".");
  const wholeStr = parts[0] ?? "0";
  const fracStr = parts[1] ?? "";

  if (fracStr.length > exp) {
    throw new MoneyError(
      "TOO_MANY_DECIMALS",
      `Value "${value}" has more than ${exp} decimal place(s) for ${currency}.`,
    );
  }

  const whole = parseInt(wholeStr, 10);
  const fracPadded = fracStr.padEnd(exp, "0");
  const frac = fracPadded.length > 0 ? parseInt(fracPadded, 10) : 0;

  const factor = 10 ** exp;
  const magnitude = whole * factor + frac;
  return negative ? -magnitude : magnitude;
}

/** Format integer minor units for display. Display only — not a calculation. */
export function formatMinorUnits(
  amountMinor: number,
  currency: CurrencyCode = DEFAULT_CURRENCY,
  locale = "fr-MA",
): string {
  const exp = getMinorUnitExponent(currency);
  const major = amountMinor / 10 ** exp; // display only
  try {
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency,
      minimumFractionDigits: exp,
      maximumFractionDigits: exp,
    }).format(major);
  } catch {
    // Fallback when the currency is not recognized by the runtime ICU.
    return `${major.toFixed(exp)} ${currency}`;
  }
}

/**
 * What the shop writes after the number, per language.
 *
 * Arabic pages say "د.م.": "MAD" is the French formatter's answer and reads as
 * a foreign label on a page that is otherwise in Arabic. The number itself is
 * formatted the same way in both languages - Western digits, comma decimals,
 * as Moroccan shops print prices - so only the label changes.
 */
const CURRENCY_LABEL_AR: Record<CurrencyCode, string> = { MAD: "د.م." };

/**
 * Format an amount for the page's language. Display only.
 *
 * One function for every price the buyer reads - product page, cards, cart,
 * checkout, order page, the WhatsApp message - so the number and its label can
 * never disagree between them. Admin, dashboards and e-mails keep
 * `formatMinorUnits`, which is French.
 */
export function formatMoney(
  amountMinor: number,
  currency: CurrencyCode = DEFAULT_CURRENCY,
  locale: "fr" | "ar" = "fr",
): string {
  const exp = getMinorUnitExponent(currency);
  const major = amountMinor / 10 ** exp; // display only
  if (locale === "ar") {
    const number = new Intl.NumberFormat("fr-MA", {
      minimumFractionDigits: exp,
      maximumFractionDigits: exp,
    }).format(major);
    return `${number} ${CURRENCY_LABEL_AR[currency] ?? currency}`;
  }
  return formatMinorUnits(amountMinor, currency);
}

export function assertSameCurrency(a: Money, b: Money): void {
  if (a.currency !== b.currency) {
    throw new MoneyError(
      "CURRENCY_MISMATCH",
      `Cannot operate on different currencies: "${a.currency}" vs "${b.currency}".`,
    );
  }
}

export function add(a: Money, b: Money): Money {
  assertSameCurrency(a, b);
  return { amountMinor: a.amountMinor + b.amountMinor, currency: a.currency };
}

export function subtract(a: Money, b: Money): Money {
  assertSameCurrency(a, b);
  return { amountMinor: a.amountMinor - b.amountMinor, currency: a.currency };
}

export function negate(a: Money): Money {
  return { amountMinor: -a.amountMinor, currency: a.currency };
}

/**
 * Multiply a unit amount by an integer quantity (e.g. line total).
 * Only integer quantities are allowed to avoid precision surprises.
 */
export function multiplyByQuantity(
  unit: Money,
  quantity: number,
): Money {
  if (!Number.isInteger(quantity)) {
    throw new MoneyError(
      "NON_INTEGER_QUANTITY",
      `Quantity must be an integer, got "${quantity}".`,
    );
  }
  return { amountMinor: unit.amountMinor * quantity, currency: unit.currency };
}

export function isZero(a: Money): boolean {
  return a.amountMinor === 0;
}

export function isNegative(a: Money): boolean {
  return a.amountMinor < 0;
}

/** Three-way comparison: -1, 0, or 1. */
export function compare(a: Money, b: Money): number {
  assertSameCurrency(a, b);
  return a.amountMinor < b.amountMinor ? -1 : a.amountMinor > b.amountMinor ? 1 : 0;
}

export function money(
  amountMinor: number,
  currency: CurrencyCode = DEFAULT_CURRENCY,
): Money {
  if (!Number.isSafeInteger(amountMinor)) {
    throw new MoneyError(
      "UNSAFE_AMOUNT",
      `Amount must be a safe integer number of minor units, got "${amountMinor}".`,
    );
  }
  return { amountMinor, currency };
}
