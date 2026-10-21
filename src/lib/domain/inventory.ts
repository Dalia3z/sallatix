/**
 * Inventory domain logic (pure, framework-agnostic).
 *
 * Inventory is modelled as `onHand` (physical stock) and `reserved` (held for
 * open orders). Available to sell = onHand - reserved. Every mutation produces
 * an explicit `InventoryMovement` for an auditable ledger.
 *
 * These functions are pure: they return a new state and never mutate their
 * input. Persistence and transactions are the responsibility of the caller.
 */

export type MovementReason =
  | "INITIAL_STOCK"
  | "ORDER_RESERVATION"
  | "ORDER_DEDUCTION"
  | "ORDER_RELEASE"
  | "MANUAL_ADJUSTMENT"
  | "RETURN_RESTOCK"
  | "DAMAGED";

export interface InventoryLine {
  sku: string;
  onHand: number;
  reserved: number;
}

export interface InventoryState {
  lines: Map<string, InventoryLine>;
}

export interface InventoryMovement {
  sku: string;
  reason: MovementReason;
  deltaOnHand: number;
  deltaReserved: number;
  referenceId?: string;
  note?: string;
}

export type InventoryErrorCode =
  | "INVALID_QUANTITY"
  | "UNKNOWN_SKU"
  | "INSUFFICIENT_STOCK"
  | "OVER_RELEASE";

export class InventoryError extends Error {
  readonly code: InventoryErrorCode;
  constructor(code: InventoryErrorCode, message: string) {
    super(message);
    this.name = "InventoryError";
    this.code = code;
  }
}

export type InventoryResult<T> =
  | { ok: true; state: InventoryState; movement: InventoryMovement; value: T }
  | { ok: false; error: InventoryError };

export function available(line: InventoryLine): number {
  return line.onHand - line.reserved;
}

export function createState(lines: InventoryLine[] = []): InventoryState {
  return { lines: new Map(lines.map((l) => [l.sku, l])) };
}

function getLine(state: InventoryState, sku: string): InventoryLine | undefined {
  return state.lines.get(sku);
}

function setLine(state: InventoryState, line: InventoryLine): InventoryState {
  const next = new Map(state.lines);
  next.set(line.sku, line);
  return { lines: next };
}

function requireLine(state: InventoryState, sku: string): InventoryLine {
  const line = getLine(state, sku);
  if (!line) {
    throw new InventoryError("UNKNOWN_SKU", `No inventory line for SKU "${sku}".`);
  }
  return line;
}

function requirePositiveQuantity(quantity: number): void {
  if (!Number.isInteger(quantity) || quantity <= 0) {
    throw new InventoryError(
      "INVALID_QUANTITY",
      `Quantity must be a positive integer, got "${quantity}".`,
    );
  }
}

/**
 * Reserve stock for a new order. Guards against overselling by checking
 * available (onHand - reserved) before incrementing reserved.
 */
export function reserve(
  state: InventoryState,
  sku: string,
  quantity: number,
  referenceId?: string,
): InventoryResult<InventoryLine> {
  requirePositiveQuantity(quantity);
  const line = requireLine(state, sku);
  if (available(line) < quantity) {
    throw new InventoryError(
      "INSUFFICIENT_STOCK",
      `Insufficient available stock for SKU "${sku}": requested ${quantity}, available ${available(line)}.`,
    );
  }
  const updated: InventoryLine = { ...line, reserved: line.reserved + quantity };
  const movement: InventoryMovement = {
    sku,
    reason: "ORDER_RESERVATION",
    deltaOnHand: 0,
    deltaReserved: quantity,
    referenceId,
  };
  return { ok: true, state: setLine(state, updated), movement, value: updated };
}

/**
 * Release a reservation (e.g. cancellation). Prevents releasing more than is
 * reserved, which would otherwise fabricate stock.
 */
export function release(
  state: InventoryState,
  sku: string,
  quantity: number,
  referenceId?: string,
): InventoryResult<InventoryLine> {
  requirePositiveQuantity(quantity);
  const line = requireLine(state, sku);
  if (line.reserved < quantity) {
    throw new InventoryError(
      "OVER_RELEASE",
      `Cannot release ${quantity} reserved unit(s) for SKU "${sku}"; only ${line.reserved} are reserved.`,
    );
  }
  const updated: InventoryLine = { ...line, reserved: line.reserved - quantity };
  const movement: InventoryMovement = {
    sku,
    reason: "ORDER_RELEASE",
    deltaOnHand: 0,
    deltaReserved: -quantity,
    referenceId,
  };
  return { ok: true, state: setLine(state, updated), movement, value: updated };
}

/**
 * Deduct stock when an order is fulfilled (shipped). Consumes the reservation
 * and reduces physical on-hand by the same amount.
 */
export function deduct(
  state: InventoryState,
  sku: string,
  quantity: number,
  referenceId?: string,
): InventoryResult<InventoryLine> {
  requirePositiveQuantity(quantity);
  const line = requireLine(state, sku);
  if (line.reserved < quantity) {
    throw new InventoryError(
      "OVER_RELEASE",
      `Cannot deduct ${quantity} unit(s) for SKU "${sku}"; only ${line.reserved} are reserved.`,
    );
  }
  if (line.onHand < quantity) {
    throw new InventoryError(
      "INSUFFICIENT_STOCK",
      `Cannot deduct ${quantity} unit(s) for SKU "${sku}"; only ${line.onHand} on hand.`,
    );
  }
  const updated: InventoryLine = {
    ...line,
    onHand: line.onHand - quantity,
    reserved: line.reserved - quantity,
  };
  const movement: InventoryMovement = {
    sku,
    reason: "ORDER_DEDUCTION",
    deltaOnHand: -quantity,
    deltaReserved: -quantity,
    referenceId,
  };
  return { ok: true, state: setLine(state, updated), movement, value: updated };
}

/** Add physical stock (initial setup, receipt, or approved return restock). */
export function restock(
  state: InventoryState,
  sku: string,
  quantity: number,
  referenceId?: string,
): InventoryResult<InventoryLine> {
  requirePositiveQuantity(quantity);
  const line = requireLine(state, sku);
  const updated: InventoryLine = { ...line, onHand: line.onHand + quantity };
  const movement: InventoryMovement = {
    sku,
    reason: "RETURN_RESTOCK",
    deltaOnHand: quantity,
    deltaReserved: 0,
    referenceId,
  };
  return { ok: true, state: setLine(state, updated), movement, value: updated };
}

/** Manual adjustment. `delta` may be positive (add) or negative (remove). */
export function adjust(
  state: InventoryState,
  sku: string,
  delta: number,
  referenceId?: string,
  reason: MovementReason = "MANUAL_ADJUSTMENT",
): InventoryResult<InventoryLine> {
  if (!Number.isInteger(delta) || delta === 0) {
    throw new InventoryError(
      "INVALID_QUANTITY",
      `Adjustment must be a non-zero integer, got "${delta}".`,
    );
  }
  const line = requireLine(state, sku);
  if (line.onHand + delta < 0) {
    throw new InventoryError(
      "INSUFFICIENT_STOCK",
      `Adjustment would make on-hand negative for SKU "${sku}".`,
    );
  }
  const updated: InventoryLine = { ...line, onHand: line.onHand + delta };
  const movement: InventoryMovement = {
    sku,
    reason,
    deltaOnHand: delta,
    deltaReserved: 0,
    referenceId,
  };
  return { ok: true, state: setLine(state, updated), movement, value: updated };
}

