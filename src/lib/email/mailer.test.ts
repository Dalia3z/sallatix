import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { sendMock } = vi.hoisted(() => ({ sendMock: vi.fn() }));

vi.mock("resend", () => ({
  Resend: class {
    emails = { send: sendMock };
  },
}));

import { DEFAULT_EMAIL_FROM, isEmailConfigured, sendEmail } from "./mailer";

describe("email sender defaults", () => {
  beforeEach(() => {
    vi.stubEnv("RESEND_API_KEY", "re_test_key");
    vi.stubEnv("SALLATIX_EMAIL_FROM", undefined);
    vi.stubEnv("EMAIL_FROM", undefined);
    vi.stubEnv("RESEND_FROM", undefined);
    sendMock.mockReset().mockResolvedValue({ data: { id: "email_123" }, error: null });
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("uses the verified-domain code default when sender env vars are unset", async () => {
    expect(isEmailConfigured()).toBe(true);
    const result = await sendEmail({ to: "buyer@example.com", subject: "Order", html: "ok" });
    expect(result).toEqual({ ok: true, id: "email_123" });
    expect(sendMock).toHaveBeenCalledWith(
      expect.objectContaining({ from: DEFAULT_EMAIL_FROM }),
    );
  });

  it("allows SALLATIX_EMAIL_FROM to override the default", async () => {
    vi.stubEnv("SALLATIX_EMAIL_FROM", "Store <orders@example.com>");
    await sendEmail({ to: "buyer@example.com", subject: "Order", html: "ok" });
    expect(sendMock).toHaveBeenCalledWith(
      expect.objectContaining({ from: "Store <orders@example.com>" }),
    );
  });

  it("ignores the generic EMAIL_FROM and RESEND_FROM variables", async () => {
    vi.stubEnv("EMAIL_FROM", "Store <stale@cinevo.com>");
    vi.stubEnv("RESEND_FROM", "Store <legacy@example.com>");
    await sendEmail({ to: "buyer@example.com", subject: "Order", html: "ok" });
    expect(sendMock).toHaveBeenCalledWith(
      expect.objectContaining({ from: DEFAULT_EMAIL_FROM }),
    );
  });

  it("returns the exact provider rejection instead of reporting success", async () => {
    sendMock.mockResolvedValue({ data: null, error: { message: "domain is not verified" } });
    const result = await sendEmail({ to: "buyer@example.com", subject: "Order", html: "ok" });
    expect(result).toEqual({ ok: false, error: "domain is not verified" });
  });
});
