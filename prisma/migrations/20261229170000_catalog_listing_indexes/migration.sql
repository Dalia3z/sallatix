-- Listing and category pages read the catalogue with the same shape:
--   WHERE status = 'PUBLISHED' AND moderationStatus = 'APPROVED'
--   [AND categoryId = $1]  ORDER BY createdAt DESC  LIMIT n OFFSET m
-- The only index today is (status, moderationStatus), so Postgres still sorts
-- every matching row before it can answer, and a category page filters rows it
-- has already fetched. These two cover the sort as well, so the first page of a
-- listing or a category is an index scan of exactly n rows.
--
-- CONCURRENTLY is not used here because Prisma runs migrations inside a
-- transaction; the tables are small enough (601 products) that the lock is
-- momentary.
CREATE INDEX IF NOT EXISTS "products_status_moderationStatus_createdAt_idx"
  ON "products" ("status", "moderationStatus", "createdAt" DESC);

CREATE INDEX IF NOT EXISTS "products_categoryId_status_moderationStatus_createdAt_idx"
  ON "products" ("categoryId", "status", "moderationStatus", "createdAt" DESC);
