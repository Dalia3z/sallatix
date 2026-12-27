import { prisma } from "@/lib/db";
import { safeQuery } from "@/lib/admin/safe-query";

/**
 * Read a cart with its items and product/variant display data.
 * Prices are always re-read from the authoritative product/variant records.
 */
export function getCartWithItems(cartId: string) {
  return safeQuery(() =>
    prisma.cart.findUnique({
      where: { id: cartId },
      include: {
        items: {
          include: {
            product: {
              select: {
                id: true,
                name: true,
                slug: true,
                priceMinor: true,
                salePriceMinor: true,
                currency: true,
                status: true,
                moderationStatus: true,
                // The cart needs it for one thing: whether this line is a
                // HeroDrop product, which decides if the order ships in two
                // parcels. Nothing else in the cart reads it.
                herodropSku: true,
                merchant: { select: { id: true, name: true } },
              },
            },
            variant: {
              select: { id: true, name: true, priceMinor: true, currency: true },
            },
          },
        },
      },
    }),
  );
}
