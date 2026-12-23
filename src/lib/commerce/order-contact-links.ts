export function normalizeMoroccanPhoneToInternationalDigits(phone: string): string | null {
  const trimmed = phone.trim();
  let digits = trimmed.replace(/\D/g, "");

  if (digits.startsWith("00")) {
    digits = digits.slice(2);
  } else if (!trimmed.startsWith("+") && digits.startsWith("0")) {
    if (digits.length !== 10 || !["5", "6", "7"].includes(digits[1] ?? "")) {
      return null;
    }
    digits = `212${digits.slice(1)}`;
  } else if (!trimmed.startsWith("+") && digits.length === 9) {
    if (!["5", "6", "7"].includes(digits[0] ?? "")) {
      return null;
    }
    digits = `212${digits}`;
  }

  if (digits.length < 8 || digits.length > 15) return null;
  return digits;
}

export function formatMoroccanDirhams(amountMinor: number): string {
  const absoluteAmount = Math.abs(amountMinor);
  const wholeDirhams = Math.floor(absoluteAmount / 100).toLocaleString("en-US");
  const fractionalCentimes = absoluteAmount % 100;
  const fraction = fractionalCentimes ? `.${String(fractionalCentimes).padStart(2, "0")}` : "";
  const sign = amountMinor < 0 ? "-" : "";
  return `${sign}${wholeDirhams}${fraction} درهم`;
}

export function buildOrderConfirmationMessage(order: {
  reference: string;
  items: readonly { name: string; quantity: number }[];
  totalLabel: string;
}): string {
  const itemSummary = order.items
    .map((item) => `${item.quantity}× ${item.name}`)
    .join("، ");
  return `السلام، معاك Sallatix. عندك طلب رقم ${order.reference}: ${itemSummary}، المجموع ${order.totalLabel}، والخلاص عند التوصيل. واش نأكدو؟`;
}

export function buildWhatsAppConfirmationUrl(phone: string, message: string): string | null {
  const digits = normalizeMoroccanPhoneToInternationalDigits(phone);
  if (!digits) return null;
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}
