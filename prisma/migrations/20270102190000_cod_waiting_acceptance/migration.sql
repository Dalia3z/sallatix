-- An order whose product is not yet an accepted COD offer is not a failed
-- order: it waits for the acceptance and then goes through. FAILED stays for
-- refusals that need the seller's own decision.
ALTER TYPE "CodPushState" ADD VALUE IF NOT EXISTS 'WAITING_ACCEPTANCE';

-- The SKUs COD refused for lack of an accepted offer, so the request can be
-- filed without reading the supplier dashboard by hand first.
CREATE TYPE "CodSkuRequestState" AS ENUM ('PENDING', 'ACCEPTED', 'REFUSED');

CREATE TABLE "cod_sku_requests" (
    "id" TEXT NOT NULL,
    "sku" TEXT NOT NULL,
    "productId" TEXT,
    "productName" TEXT NOT NULL,
    "state" "CodSkuRequestState" NOT NULL DEFAULT 'PENDING',
    "orderId" TEXT,
    "orderReference" TEXT,
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "cod_sku_requests_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "cod_sku_requests_sku_key" ON "cod_sku_requests"("sku");
CREATE INDEX "cod_sku_requests_state_idx" ON "cod_sku_requests"("state");
