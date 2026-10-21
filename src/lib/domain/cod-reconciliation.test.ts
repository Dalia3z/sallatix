import { describe, expect, it } from "vitest";
import { evaluateCodSettlement } from "./cod-reconciliation";

describe("COD settlement reconciliation", () => {
  it("never treats delivery alone as reconciled or paid", () => {
    const result = evaluateCodSettlement({
      expectedMinor: 5000,
      delivered: true,
      collectedReportedMinor: null,
      remittedReceivedMinor: null,
    });
    expect(result.reconciled).toBe(false);
    expect(result.awaitingRemittance).toBe(true);
    expect(result.state).toBe("REMITTANCE_EXPECTED");
  });

  it("reconciles when collected == remitted == expected", () => {
    const result = evaluateCodSettlement({
      expectedMinor: 5000,
      delivered: true,
      collectedReportedMinor: 5000,
      remittedReceivedMinor: 5000,
    });
    expect(result.reconciled).toBe(true);
    expect(result.state).toBe("RECONCILED");
    expect(result.remittanceDiscrepancyMinor).toBe(0);
    expect(result.collectedVsExpectedMinor).toBe(0);
  });

  it("flags a discrepancy when remittance differs from collected", () => {
    const result = evaluateCodSettlement({
      expectedMinor: 5000,
      delivered: true,
      collectedReportedMinor: 5000,
      remittedReceivedMinor: 4800,
    });
    expect(result.reconciled).toBe(false);
    expect(result.state).toBe("DISCREPANCY");
    expect(result.remittanceDiscrepancyMinor).toBe(200);
  });

  it("flags a discrepancy when collected differs from expected even if remitted matches collected", () => {
    const result = evaluateCodSettlement({
      expectedMinor: 5000,
      delivered: true,
      collectedReportedMinor: 4500,
      remittedReceivedMinor: 4500,
    });
    expect(result.reconciled).toBe(false);
    expect(result.state).toBe("DISCREPANCY");
    expect(result.collectedVsExpectedMinor).toBe(-500);
  });

  it("awaits remittance when collection is reported but not yet remitted", () => {
    const result = evaluateCodSettlement({
      expectedMinor: 5000,
      delivered: true,
      collectedReportedMinor: 5000,
      remittedReceivedMinor: null,
    });
    expect(result.reconciled).toBe(false);
    expect(result.awaitingRemittance).toBe(true);
    expect(result.state).toBe("COLLECTED_REPORTED");
  });

  it("stays in EXPECTED state before delivery and collection", () => {
    const result = evaluateCodSettlement({
      expectedMinor: 5000,
      delivered: false,
      collectedReportedMinor: null,
      remittedReceivedMinor: null,
    });
    expect(result.reconciled).toBe(false);
    expect(result.state).toBe("EXPECTED");
    expect(result.awaitingRemittance).toBe(false);
  });
});
