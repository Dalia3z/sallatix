/**
 * Cash-on-delivery (COD) settlement reconciliation.
 *
 * A carrier reporting "delivered" does NOT mean the seller received the
 * collected cash. Delivery, cash collection, remittance and reconciliation are
 * distinct facts and are modelled as such.
 *
 * Sallatix does not hold or transfer funds; this is a tracking and accounting
 * workflow between merchant and carrier.
 */

export type SettlementState =
  | "EXPECTED"
  | "COLLECTED_REPORTED"
  | "REMITTANCE_EXPECTED"
  | "REMITTED"
  | "RECONCILED"
  | "DISCREPANCY";

export interface CodFacts {
  /** Expected amount to be collected on delivery (integer minor units). */
  expectedMinor: number;
  /** Carrier reported that delivery was completed. */
  delivered: boolean;
  /** Carrier-reported amount collected (minor units), or null if not reported. */
  collectedReportedMinor: number | null;
  /** Merchant-confirmed remittance received (minor units), or null. */
  remittedReceivedMinor: number | null;
}

export interface SettlementResult {
  state: SettlementState;
  /** collected - remitted, when both are known. Null otherwise. */
  remittanceDiscrepancyMinor: number | null;
  /** collected - expected, when collected is known. Null otherwise. */
  collectedVsExpectedMinor: number | null;
  /** True only when collected == remitted == expected. */
  reconciled: boolean;
  awaitingRemittance: boolean;
}

/**
 * Evaluate COD settlement facts into a settlement state.
 *
 * Delivered alone never yields RECONCILED or a "paid" state.
 */
export function evaluateCodSettlement(facts: CodFacts): SettlementResult {
  const { expectedMinor, delivered, collectedReportedMinor, remittedReceivedMinor } =
    facts;

  const collectedVsExpectedMinor =
    collectedReportedMinor === null ? null : collectedReportedMinor - expectedMinor;

  if (collectedReportedMinor === null) {
    // No collection reported. Delivery alone is not collection.
    return {
      state: delivered ? "REMITTANCE_EXPECTED" : "EXPECTED",
      remittanceDiscrepancyMinor: null,
      collectedVsExpectedMinor: null,
      reconciled: false,
      awaitingRemittance: delivered,
    };
  }

  const collectedState: SettlementState = "COLLECTED_REPORTED";

  if (remittedReceivedMinor === null) {
    // Collected reported but remittance not yet received/recorded.
    return {
      state: collectedState,
      remittanceDiscrepancyMinor: null,
      collectedVsExpectedMinor,
      reconciled: false,
      awaitingRemittance: true,
    };
  }

  const remittanceDiscrepancyMinor =
    collectedReportedMinor - remittedReceivedMinor;

  const matchesExpected = collectedVsExpectedMinor === 0;
  const matchesRemittance = remittanceDiscrepancyMinor === 0;

  if (matchesExpected && matchesRemittance) {
    return {
      state: "RECONCILED",
      remittanceDiscrepancyMinor: 0,
      collectedVsExpectedMinor: 0,
      reconciled: true,
      awaitingRemittance: false,
    };
  }

  return {
    state: "DISCREPANCY",
    remittanceDiscrepancyMinor,
    collectedVsExpectedMinor,
    reconciled: false,
    awaitingRemittance: false,
  };
}

/** True if the settlement is fully reconciled. */
export function isReconciled(state: SettlementState): boolean {
  return state === "RECONCILED";
}
