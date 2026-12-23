/**
 * The one migration this store still has pending, embedded as text.
 *
 * A serverless request cannot read prisma/migrations off the filesystem: the
 * deployment bundle only carries what the code imports. So the exact contents
 * of
 *   prisma/migrations/20261223120000_guest_checkout/migration.sql
 * live here, and the checksum Prisma records is computed from this same text at
 * run time - never typed by hand. sha256 of the file at the time it was embedded:
 *   f74fa76606f827eb0fc38b43c4ec1d06ab94ee4cf27beca0c500a70d6eed60aa
 *
 * DELETE THIS MODULE (and the bootstrap route that uses it) once the migration
 * is applied on the live database.
 */
export const PENDING_MIGRATION = {
  name: "20261223120000_guest_checkout",
  sql: `-- Guest checkout: an order (and the order group and address behind it) may
-- have no account. contactEmail is the address the buyer typed, used to reach
-- them about the order and to send the signed order link.

-- AlterTable
ALTER TABLE "orders" ALTER COLUMN "buyerId" DROP NOT NULL,
ADD COLUMN "contactEmail" TEXT;

-- AlterTable
ALTER TABLE "order_groups" ALTER COLUMN "buyerId" DROP NOT NULL;

-- AlterTable
ALTER TABLE "addresses" ALTER COLUMN "userId" DROP NOT NULL;
`,
} as const;

/** sha256 of the migration SQL, as Prisma stores it in _prisma_migrations. */
import { createHash } from "node:crypto";

export function migrationChecksum(sql: string): string {
  return createHash("sha256").update(sql, "utf8").digest("hex");
}
