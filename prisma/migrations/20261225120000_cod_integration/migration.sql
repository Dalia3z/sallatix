-- COD Solutions integration.
--
-- codSku links a store product to the supplier's catalogue: the COD order API
-- takes a product_sku from their catalogue, not our cuid. Nullable, because a
-- product that has no confirmed match must never be pushed to COD.
ALTER TABLE "products" ADD COLUMN "codSku" TEXT;
CREATE UNIQUE INDEX "products_codSku_key" ON "products"("codSku");

CREATE TYPE "CodPushState" AS ENUM ('PENDING', 'PUSHED', 'FAILED');

-- One row per store order that should exist at COD. Unique on orderId is the
-- local idempotency guard: COD has no idempotency key, so a second push must be
-- impossible at the database level, not only in the code path.
CREATE TABLE "cod_orders" (
    "id" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "state" "CodPushState" NOT NULL DEFAULT 'PENDING',
    "codOrderId" TEXT,
    "codRef" TEXT,
    "lastStatus" TEXT,
    "lastError" TEXT,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "history" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "cod_orders_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "cod_orders_orderId_key" ON "cod_orders"("orderId");
CREATE INDEX "cod_orders_state_idx" ON "cod_orders"("state");

ALTER TABLE "cod_orders" ADD CONSTRAINT "cod_orders_orderId_fkey"
    FOREIGN KEY ("orderId") REFERENCES "orders"("id") ON DELETE CASCADE ON UPDATE CASCADE;
