-- Where the buyer came from, recorded on the order.
--
-- Additive only: every column is nullable, so existing orders keep their rows
-- and read as "no visit record" rather than being given a source they never had.
ALTER TABLE "orders"
  ADD COLUMN "attributionSource" TEXT,
  ADD COLUMN "attributionMedium" TEXT,
  ADD COLUMN "attributionCampaign" TEXT,
  ADD COLUMN "attributionReferrer" TEXT,
  ADD COLUMN "attributionLandingPath" TEXT,
  ADD COLUMN "attributionFirstVisitAt" TIMESTAMP(3),
  ADD COLUMN "attributionClientId" TEXT,
  ADD COLUMN "purchaseEventSentAt" TIMESTAMP(3);

-- Reporting reads orders by channel.
CREATE INDEX "orders_attributionSource_idx" ON "orders"("attributionSource");
