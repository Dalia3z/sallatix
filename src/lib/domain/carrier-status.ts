/**
 * Carrier status normalization.
 *
 * Provider-specific statuses are normalized into a single internal model while
 * the original status is always preserved at the event level (see the
 * ShipmentEvent model). This module never discards the provider's original
 * value; it only maps it.
 *
 * IMPORTANT (spec 1.2 / 11.9): the Digylog mapping is intentionally EMPTY.
 * Digylog's real status vocabulary is UNVERIFIED (no official API docs were
 * provided yet). Until verified, every Digylog status normalizes to UNKNOWN so
 * the platform never fabricates a meaning for an unverified status string.
 */

export type NormalizedShipmentStatus =
  | "DRAFT"
  | "CREATION_REQUESTED"
  | "CREATED"
  | "PICKUP_SCHEDULED"
  | "COLLECTED"
  | "IN_TRANSIT"
  | "OUT_FOR_DELIVERY"
  | "DELIVERY_ATTEMPTED"
  | "DELIVERED"
  | "RETURNED"
  | "CANCELLED"
  | "EXCEPTION"
  | "UNKNOWN";

/** Lowercased raw status -> normalized status, keyed by provider code. */
export type CarrierStatusMap = Readonly<Record<string, NormalizedShipmentStatus>>;

/**
 * Mock carrier status map (development/test only). Used by the mock adapter and
 * fixtures. Clearly labelled as a synthetic provider.
 */
export const MOCK_CARRIER_STATUS_MAP: CarrierStatusMap = {
  created: "CREATED",
  "pickup scheduled": "PICKUP_SCHEDULED",
  collected: "COLLECTED",
  "in transit": "IN_TRANSIT",
  "out for delivery": "OUT_FOR_DELIVERY",
  "delivery attempted": "DELIVERY_ATTEMPTED",
  delivered: "DELIVERED",
  returned: "RETURNED",
  cancelled: "CANCELLED",
  exception: "EXCEPTION",
};

/**
 * Digylog status map. UNVERIFIED — intentionally empty until the official
 * API documentation is obtained and its status vocabulary is confirmed.
 */
export const DIGYLOG_STATUS_MAP: CarrierStatusMap = {};

export const STATUS_MAPS: Readonly<Record<string, CarrierStatusMap>> = {
  mock: MOCK_CARRIER_STATUS_MAP,
  digylog: DIGYLOG_STATUS_MAP,
};

export function normalizeCarrierStatus(
  providerCode: string,
  rawStatus: string,
): NormalizedShipmentStatus {
  const map = STATUS_MAPS[providerCode];
  if (!map) {
    return "UNKNOWN";
  }
  const normalized = map[rawStatus.trim().toLowerCase()];
  return normalized ?? "UNKNOWN";
}

const TERMINAL_SHIPMENT_STATUSES: readonly NormalizedShipmentStatus[] = [
  "DELIVERED",
  "RETURNED",
  "CANCELLED",
];

export function isTerminalShipmentStatus(
  status: NormalizedShipmentStatus,
): boolean {
  return TERMINAL_SHIPMENT_STATUSES.includes(status);
}

/** Statuses that indicate the parcel reached the buyer (delivery evidence). */
export function indicatesDelivery(
  status: NormalizedShipmentStatus,
): boolean {
  return status === "DELIVERED";
}
