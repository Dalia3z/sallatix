/**
 * Catalog data-access layer.
 *
 * Public queries filter to PUBLISHED + APPROVED products only. Seller queries
 * always filter by the owned merchant id (tenant isolation is enforced here, on
 * the server — never via client-supplied ids).
 */
import type { Condition } from "@/generated/prisma/enums";
import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db";
import { safeQuery } from "@/lib/admin/safe-query";

const PUBLIC_WHERE = {
  status: "PUBLISHED",
  moderationStatus: "APPROVED",
} as const;

/**
 * Cover selection: the gallery row an admin flagged `isPrimary` is the cover,
 * and `position` only orders the rest of the gallery.
 *
 * Nothing read `isPrimary` here before the admin cover control existed — the
 * cover was just the lowest position — so the flag could not change what a
 * shopper saw. Every product currently has exactly one primary and it is also
 * the lowest position, so preferring the flag changes nothing until a cover is
 * set on purpose through /admin/catalog/[id]/images.
 */

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface PublicProduct {
  id: string;
  name: string;
  slug: string;
  priceMinor: number;
  salePriceMinor: number | null;
  deliveryFeeMinor: number | null;
  currency: string;
  brand: string | null;
  condition: string;
  category: { name: string; slug: string } | null;
  merchant: { name: string };
  images: Array<{ objectKey: string; altText: string | null }>;
  reviews: Array<{ rating: number }>;
  createdAt: Date;
}

export interface PublicProductFilters {
  query?: string;
  categorySlug?: string;
  minPriceMinor?: number;
  maxPriceMinor?: number;
  minRating?: number;
  condition?: string;
  sort?: string;
}

const CONDITIONS = new Set(["NEW", "USED", "REFURBISHED"]);

export function listPublicProducts(
  page = 1,
  pageSize = 12,
  filters: PublicProductFilters = {},
) {
  const safePage = Math.max(1, page);
  const safeSize = Math.min(48, Math.max(1, pageSize));
  const query = filters.query?.trim();
  const categorySlug = filters.categorySlug?.trim();
  const minPriceMinor = filters.minPriceMinor;
  const maxPriceMinor = filters.maxPriceMinor;
  const minRating = filters.minRating;
  const condition = filters.condition?.trim().toUpperCase();
  const sort = filters.sort ?? "newest";
  const orderBy: Prisma.ProductOrderByWithRelationInput =
    sort === "price-asc"
      ? { priceMinor: "asc" }
      : sort === "price-desc"
        ? { priceMinor: "desc" }
        : { createdAt: "desc" };

  const where: Prisma.ProductWhereInput = {
    ...PUBLIC_WHERE,
    ...(query
      ? {
          OR: [
            { name: { contains: query, mode: "insensitive" } },
            { brand: { contains: query, mode: "insensitive" } },
            { description: { contains: query, mode: "insensitive" } },
          ],
        }
      : {}),
    ...(categorySlug ? { category: { slug: categorySlug } } : {}),
    ...(minPriceMinor != null || maxPriceMinor != null
      ? {
          priceMinor: {
            ...(minPriceMinor != null ? { gte: minPriceMinor } : {}),
            ...(maxPriceMinor != null ? { lte: maxPriceMinor } : {}),
          },
        }
      : {}),
    ...(minRating != null && minRating >= 1 && minRating <= 5
      ? {
          reviews: {
            some: {
              rating: { gte: minRating },
              status: "PUBLISHED",
              type: "PRODUCT",
            },
          },
        }
      : {}),
    ...(condition && CONDITIONS.has(condition)
      ? { condition: condition as Condition }
      : {}),
  };
  return safeQuery(async (): Promise<Paginated<PublicProduct>> => {
    const [total, items] = await Promise.all([
      prisma.product.count({ where }),
      prisma.product.findMany({
        where,
        orderBy,
        skip: (safePage - 1) * safeSize,
        take: safeSize,
        select: {
          id: true,
          name: true,
          slug: true,
          priceMinor: true,
          salePriceMinor: true,
          deliveryFeeMinor: true,
          condition: true,
          currency: true,
          brand: true,
          category: { select: { name: true, slug: true } },
          merchant: { select: { name: true } },
          images: {
            select: { objectKey: true, altText: true },
            orderBy: [{ isPrimary: "desc" }, { position: "asc" }],
            take: 1,
          },
          reviews: {
            where: { status: "PUBLISHED", type: "PRODUCT" },
            select: { rating: true },
          },
          createdAt: true,
        },
      }),
    ]);
    return {
      items,
      total,
      page: safePage,
      pageSize: safeSize,
      totalPages: Math.max(1, Math.ceil(total / safeSize)),
    };
  });
}

/**
 * Products whose price is currently reduced.
 *
 * Prisma cannot compare two columns in a `where`, so the sale flag is filtered
 * in memory over a bounded page of reduced products. The homepage hides the
 * whole section when this comes back empty, rather than showing a shelf that
 * claims a discount the catalogue does not have.
 */
export function listSaleProducts(limit = 8) {
  const safeLimit = Math.min(24, Math.max(1, limit));
  return safeQuery(async (): Promise<PublicProduct[]> => {
    const rows = await prisma.product.findMany({
      where: { ...PUBLIC_WHERE, salePriceMinor: { not: null } },
      orderBy: { createdAt: "desc" },
      take: 24,
      select: {
        id: true,
        name: true,
        slug: true,
        priceMinor: true,
        salePriceMinor: true,
        deliveryFeeMinor: true,
        condition: true,
        currency: true,
        brand: true,
        category: { select: { name: true, slug: true } },
        merchant: { select: { name: true } },
        images: {
          select: { objectKey: true, altText: true },
          orderBy: [{ isPrimary: "desc" }, { position: "asc" }],
          take: 1,
        },
        reviews: {
          where: { status: "PUBLISHED", type: "PRODUCT" },
          select: { rating: true },
        },
        createdAt: true,
      },
    });
    return rows
      .filter((row) => row.salePriceMinor != null && row.salePriceMinor < row.priceMinor)
      .slice(0, safeLimit);
  });
}

export function getPublicProductBySlug(slug: string) {
  return safeQuery(() =>
    prisma.product.findFirst({
      where: { slug, status: "PUBLISHED", moderationStatus: "APPROVED" },
      select: {
        id: true,
        name: true,
        slug: true,
        description: true,
        brand: true,
        priceMinor: true,
        salePriceMinor: true,
        deliveryFeeMinor: true,
        currency: true,
        condition: true,
        weightGrams: true,
        lengthCm: true,
        widthCm: true,
        heightCm: true,
        category: { select: { name: true, slug: true } },
        merchant: { select: { id: true, name: true, slug: true } },
        inventory: { select: { onHand: true, reserved: true } },
        variants: {
          select: {
            id: true,
            name: true,
            priceMinor: true,
            currency: true,
            attributes: true,
          },
          orderBy: { position: "asc" },
        },
        images: {
          select: { objectKey: true, altText: true },
          orderBy: [{ isPrimary: "desc" }, { position: "asc" }],
        },
        reviews: {
          where: { status: "PUBLISHED", type: "PRODUCT" },
          select: {
            rating: true,
            title: true,
            body: true,
            createdAt: true,
            buyer: { select: { name: true } },
          },
          orderBy: { createdAt: "desc" },
        },
        createdAt: true,
      },
    }),
  );
}

export function listSellerProducts(merchantId: string) {
  return safeQuery(() =>
    prisma.product.findMany({
      where: { merchantId },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        slug: true,
        priceMinor: true,
        currency: true,
        status: true,
        moderationStatus: true,
        createdAt: true,
        inventory: { select: { id: true, onHand: true, reserved: true } },
      },
    }),
  );
}

export function getSellerProduct(merchantId: string, productId: string) {
  return safeQuery(() =>
    prisma.product.findFirst({
      where: { id: productId, merchantId },
      select: {
        id: true,
        name: true,
        slug: true,
        description: true,
        brand: true,
        sku: true,
        priceMinor: true,
        salePriceMinor: true,
        deliveryFeeMinor: true,
        currency: true,
        condition: true,
        status: true,
        moderationStatus: true,
        categoryId: true,
        weightGrams: true,
        lengthCm: true,
        widthCm: true,
        heightCm: true,
        createdAt: true,
        images: {
          select: { id: true, objectKey: true, altText: true },
          orderBy: [{ isPrimary: "desc" }, { position: "asc" }],
        },
      },
    }),
  );
}

export interface CategoryWithCount {
  id: string;
  name: string;
  slug: string;
  productCount: number;
}

/**
 * Active categories with how many products are actually buyable in each.
 *
 * Used to pick a short, honest selection for the homepage: the categories that
 * have something to sell come first, then the rest in the order the store owner
 * set. A category nobody can buy from does not earn a tile above the products.
 */
export function listActiveCategoriesWithCounts() {
  return safeQuery(async (): Promise<CategoryWithCount[]> => {
    const rows = await prisma.category.findMany({
      where: { isActive: true },
      orderBy: { position: "asc" },
      select: {
        id: true,
        name: true,
        slug: true,
        _count: {
          select: {
            products: {
              where: { status: "PUBLISHED", moderationStatus: "APPROVED" },
            },
          },
        },
      },
    });
    return rows.map((row) => ({
      id: row.id,
      name: row.name,
      slug: row.slug,
      productCount: row._count.products,
    }));
  });
}

export function listActiveCategories() {
  return safeQuery(() =>
    prisma.category.findMany({
      where: { isActive: true },
      orderBy: { position: "asc" },
      select: { id: true, name: true, slug: true },
    }),
  );
}

/**
 * One active category by slug, with how many products a buyer can actually order
 * in it. Null when the slug is unknown or the category was switched off, which
 * is what lets the category page answer a real 404 instead of rendering an
 * empty shell a crawler would index.
 */
export function getActiveCategoryBySlug(slug: string) {
  return safeQuery(async (): Promise<CategoryWithCount | null> => {
    const row = await prisma.category.findFirst({
      where: { slug, isActive: true },
      select: {
        id: true,
        name: true,
        slug: true,
        _count: {
          select: {
            products: {
              where: { status: "PUBLISHED", moderationStatus: "APPROVED" },
            },
          },
        },
      },
    });
    if (!row) return null;
    return {
      id: row.id,
      name: row.name,
      slug: row.slug,
      productCount: row._count.products,
    };
  });
}

/** Related products ("you may also like") — same category, excluding current. */
export function listRelatedProducts(
  categorySlug: string | null | undefined,
  excludeSlug: string,
  limit = 4,
) {
  return safeQuery(() =>
    prisma.product.findMany({
      where: {
        status: "PUBLISHED",
        moderationStatus: "APPROVED",
        slug: { not: excludeSlug },
        ...(categorySlug ? { category: { slug: categorySlug } } : {}),
      },
      take: limit,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        slug: true,
        priceMinor: true,
        salePriceMinor: true,
        deliveryFeeMinor: true,
        currency: true,
        brand: true,
        condition: true,
        category: { select: { name: true, slug: true } },
        merchant: { select: { name: true } },
        images: {
          select: { objectKey: true, altText: true },
          orderBy: [{ isPrimary: "desc" }, { position: "asc" }],
          take: 1,
        },
        reviews: {
          where: { status: "PUBLISHED", type: "PRODUCT" },
          select: { rating: true },
        },
        createdAt: true,
      },
    }),
  );
}

/** Published products whose available stock is low (for the seller dashboard). */
export function getSellerLowStock(merchantId: string) {
  return safeQuery(() =>
    prisma.product.findMany({
      where: {
        merchantId,
        status: "PUBLISHED",
        inventory: { some: { onHand: { lte: 8 } } },
      },
      orderBy: { createdAt: "asc" },
      take: 8,
      select: {
        id: true,
        name: true,
        slug: true,
        inventory: { select: { onHand: true } },
      },
    }),
  );
}
