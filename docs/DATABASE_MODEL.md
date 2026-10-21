# Database Model

Target: **PostgreSQL** via Prisma ORM 6. Monetary amounts are stored as integer
minor units (`Int`) with an explicit `currency` column — never floats, never a
bare amount without currency.

## Entity groups

**Identity & access**
- `users` — email, passwordHash, phone, name, `role`, `status`, locale.
- `addresses` — shipping/billing addresses tied to a user.

**Merchant**
- `merchants` — owner (1:1 with user), name, slug, status, verification state.
- `merchant_settings` — currency, service area, COD toggle.
- `merchant_verifications` — separate records per verification type.
- `merchant_carrier_preferences` — preferred/excluded carriers per merchant.

**Catalog**
- `categories` — self-referencing hierarchy (`parentId`).
- `products` — merchant, category, name, slug, priceMinor, condition, status,
  moderationStatus, weight/dimensions, SEO metadata.
- `product_variants`, `product_images`, `product_attributes`,
  `product_moderation_records`.

**Inventory**
- `inventory_items` — `onHand` + `reserved` per product/variant, low-stock
  threshold. Available = onHand - reserved.
- `inventory_movements` — auditable ledger (reason, deltas, reference).

**Commerce**
- `orders` — buyer, merchant, separate `status` (OrderState), `paymentState`,
  `paymentMethod`, subtotal/discount/deliveryFee/total (minor units),
  idempotency key.
- `order_items` — snapshots (nameSnapshot, skuSnapshot, unitPriceMinor).
- `order_events` — immutable history (type, previous/new state, source, actor).

**Payments & finance**
- `payments` — provider, method, state, amount, external reference.
- `payment_events` — provider-reported events with a `verified` flag.
- `settlements` — COD expected/collected/remitted amounts and discrepancy.

**Logistics**
- `carriers` — code, name, status, capabilities (JSON), regions, COD support.
- `shipments` — order (1:1), carrier, external id, tracking number, state.
- `shipment_events` — source (carrier vs manual), raw + normalized status,
  idempotency key.
- `carrier_webhook_events` — deduplication via `[carrierId, eventId]` unique.
- `returns` — return state and investigation result.

**Trust**
- `reviews` — eligibility via `orderId`; product/merchant/delivery types.
- `disputes` + `dispute_evidence`.

**Communication & privacy**
- `notifications` + `notification_delivery_attempts`.
- `consent_preferences`.

**Audit**
- `audit_logs` — action, entity, actor, metadata, IP, timestamp.

## Key invariants

- `users.email`, `merchants.slug`, `products.slug`, `orders.reference`,
  `orders.idempotencyKey` are unique.
- `reviews` has a unique `[orderId, productId, type]` constraint to prevent
  duplicate review abuse.
- `shipments.orderId` and `settlements.orderId` are unique (one shipment /
  one settlement per order for the single-seller MVP).
- Enforced state types are enums, not free strings, for all critical lifecycles.

## Deferred

Cart/cart-item persistence is deferred; checkout is modelled as direct
order creation for the MVP (multi-seller checkout is explicitly out of scope).
A full double-entry financial ledger is deferred until commissions/payouts are
implemented (spec 12.3).
