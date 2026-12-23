import { describe, expect, it } from "vitest";
import {
  buildOrderConfirmationMessage,
  buildWhatsAppConfirmationUrl,
  formatMoroccanDirhams,
  normalizeMoroccanPhoneToInternationalDigits,
} from "./order-contact-links";

describe("seller order contact links", () => {
  it("normalizes Moroccan local numbers and keeps international numbers", () => {
    expect(normalizeMoroccanPhoneToInternationalDigits("+212 716 481 333")).toBe("212716481333");
    expect(normalizeMoroccanPhoneToInternationalDigits("06 16 12 34 56")).toBe("212616123456");
    expect(normalizeMoroccanPhoneToInternationalDigits("616 12 34 56")).toBe("212616123456");
    expect(normalizeMoroccanPhoneToInternationalDigits("0033 6 12 34 56 78")).toBe("33612345678");
  });

  it("rejects phone values that cannot form a reliable link", () => {
    expect(normalizeMoroccanPhoneToInternationalDigits("not a phone number")).toBeNull();
    expect(normalizeMoroccanPhoneToInternationalDigits("0123456789")).toBeNull();
  });

  it("builds the confirmation text from the order data and encodes it in wa.me", () => {
    const message = buildOrderConfirmationMessage({
      reference: "ORD-123",
      items: [
        { name: "رف أحذية", quantity: 1 },
        { name: "مصباح شمسي", quantity: 2 },
      ],
      totalLabel: "200 درهم",
    });
    expect(message).toContain("ORD-123");
    expect(message).toContain("1× رف أحذية");
    expect(message).toContain("2× مصباح شمسي");
    expect(message).toContain("200 درهم");
    expect(message).toContain("الخلاص عند التوصيل");

    const url = buildWhatsAppConfirmationUrl("+212 716 481 333", message);
    expect(url).toContain("https://wa.me/212716481333?text=");
    expect(new URL(url!).searchParams.get("text")).toBe(message);
    expect(buildWhatsAppConfirmationUrl("bad", "message")).toBeNull();
  });

  it("formats MAD totals from minor units without floating-point arithmetic", () => {
    expect(formatMoroccanDirhams(20000)).toBe("200 درهم");
    expect(formatMoroccanDirhams(20050)).toBe("200.50 درهم");
  });
});
