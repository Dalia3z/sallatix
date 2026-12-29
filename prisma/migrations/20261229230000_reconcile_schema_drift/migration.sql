-- Reconcile the repository with the production database.
--
-- These seven columns exist in production and in schema.prisma, but no
-- migration ever created them: they were applied straight to the database at
-- some point. A database built from this repository therefore did not match
-- the one the store actually runs on, and the preview database proved it - the
-- catalogue query selects products."deliveryFeeMinor" and failed on a database
-- that came from these migrations alone.
--
-- IF NOT EXISTS is deliberate: production already has every one of them, so
-- this migration has to be a no-op there and a real change on a fresh
-- database. Both end in the same schema, which is the point.
ALTER TABLE "merchant_verifications" ADD COLUMN IF NOT EXISTS "documentUrl" TEXT;
ALTER TABLE "merchants" ADD COLUMN IF NOT EXISTS "city" TEXT;
ALTER TABLE "merchants" ADD COLUMN IF NOT EXISTS "coverImageUrl" TEXT;
ALTER TABLE "merchants" ADD COLUMN IF NOT EXISTS "operatingHours" TEXT;
ALTER TABLE "merchants" ADD COLUMN IF NOT EXISTS "phone" TEXT;
ALTER TABLE "merchants" ADD COLUMN IF NOT EXISTS "region" TEXT;
ALTER TABLE "products" ADD COLUMN IF NOT EXISTS "deliveryFeeMinor" INTEGER;
