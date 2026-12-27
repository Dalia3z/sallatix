-- HeroDrop integration.
--
-- HeroDrop is the store's second supplier. herodropSku is the same contract as
-- codSku: the push takes a SKU from their catalogue, never our cuid, and a
-- product with no HeroDrop SKU must never be sent.
ALTER TABLE "products" ADD COLUMN "herodropSku" TEXT;
CREATE UNIQUE INDEX "products_herodropSku_key" ON "products"("herodropSku");

CREATE TYPE "HerodropPushState" AS ENUM ('PENDING', 'PUSHED', 'FAILED');

-- One row per store order that should exist at HeroDrop. Unique on orderId is
-- the local idempotency guard, the same shape as cod_orders.
CREATE TABLE "herodrop_orders" (
    "id" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "state" "HerodropPushState" NOT NULL DEFAULT 'PENDING',
    "herodropOrderNumber" TEXT,
    "lastError" TEXT,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "herodrop_orders_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "herodrop_orders_orderId_key" ON "herodrop_orders"("orderId");
CREATE INDEX "herodrop_orders_state_idx" ON "herodrop_orders"("state");

ALTER TABLE "herodrop_orders" ADD CONSTRAINT "herodrop_orders_orderId_fkey"
    FOREIGN KEY ("orderId") REFERENCES "orders"("id") ON DELETE CASCADE ON UPDATE CASCADE;
