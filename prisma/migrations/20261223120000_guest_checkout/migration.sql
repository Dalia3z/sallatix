-- Guest checkout: an order (and the order group and address behind it) may
-- have no account. contactEmail is the address the buyer typed, used to reach
-- them about the order and to send the signed order link.

-- AlterTable
ALTER TABLE "orders" ALTER COLUMN "buyerId" DROP NOT NULL,
ADD COLUMN "contactEmail" TEXT;

-- AlterTable
ALTER TABLE "order_groups" ALTER COLUMN "buyerId" DROP NOT NULL;

-- AlterTable
ALTER TABLE "addresses" ALTER COLUMN "userId" DROP NOT NULL;
