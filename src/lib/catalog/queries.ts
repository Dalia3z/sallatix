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
  description?: string | null;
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
  /** Set by listPublicProducts, which gets ratings in one grouped query. */
  ratingAverage?: number | null;
  reviewCount?: number;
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

const LIST_TTL_MS = 60_000;
const LIST_CACHE_MAX = 60;
const listPageCache = new Map<string, { at: number; data: Paginated<PublicProduct> }>();

/**
 * Drop the in-process listing cache.
 *
 * The cache exists so the first page of the listing costs nothing, and it is
 * held for a minute. That minute is fine while nothing changes and wrong the
 * moment a price does: the page that regenerates right after a price change
 * would be built from a list that still carries the old price, and would then
 * be served for its whole revalidate window. Every write that changes what a
 * listing shows clears it, so the page that regenerates reads the catalogue.
 */
export function clearPublicProductListCache(): void {
  listPageCache.clear();
}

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
  // The listing is the page that sells, and it is also the page that paid the
  // most for its data: first byte arrives in ~0.3s and then the grid streams
  // for another ~1.3s while Prisma runs the count plus the page of products
  // with five relations each. Holding a page of results for a minute in the
  // process makes the common case - the same first page, the same few sorts
  // and filters - cost nothing. A price or stock change lands within a minute.
  const cacheKey = JSON.stringify([safePage, safeSize, filters]);
  const cached = listPageCache.get(cacheKey);
  if (cached && Date.now() - cached.at < LIST_TTL_MS) {
    return Promise.resolve({ ok: true as const, data: cached.data });
  }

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
          // Needed by the sitemap, which applies the same indexability rule as
          // the product page: a thin page is not listed and says noindex.
          description: true,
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
            orderBy: { position: "asc" },
            take: 1,
          },
          createdAt: true,
        },
      }),
    ]);

    // Ratings, for just the products on this page, in one grouped query. The
    // old select pulled every published review row for each product - a shop
    // with 200 reviews paid for 200 rows to draw one star.
    const ids = items.map((item) => item.id);
    const ratings = ids.length
      ? await prisma.review.groupBy({
          by: ["productId"],
          where: { productId: { in: ids }, status: "PUBLISHED", type: "PRODUCT" },
          _avg: { rating: true },
          _count: { _all: true },
        })
      : [];
    const byProduct = new Map(
      ratings.map((row) => [row.productId, { average: row._avg.rating ?? null, count: row._count._all }]),
    );
    const withRatings = items.map((item) => {
      const rating = byProduct.get(item.id);
      return {
        ...item,
        reviews: [],
        ratingAverage: rating?.average ?? null,
        reviewCount: rating?.count ?? 0,
      };
    });
    const pageResult = {
      items: withRatings,
      total,
      page: safePage,
      pageSize: safeSize,
      totalPages: Math.max(1, Math.ceil(total / safeSize)),
    };
    listPageCache.set(cacheKey, { at: Date.now(), data: pageResult });
    if (listPageCache.size > LIST_CACHE_MAX) {
      const oldest = [...listPageCache.entries()].sort((a, b) => a[1].at - b[1].at)[0];
      if (oldest) listPageCache.delete(oldest[0]);
    }
    return pageResult;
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
          orderBy: { position: "asc" },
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
          orderBy: { position: "asc" },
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

/**
 * A curated selection of products, by slug, in the order the list gives them.
 *
 * Only what a buyer can actually order comes back: a slug that is unpublished,
 * archived or gone is dropped rather than rendered as a card that leads nowhere.
 * The selection page and its homepage row both read this, so they can never show
 * different things.
 */
export function getProductsBySlugs(slugs: readonly string[]) {
  return safeQuery(async (): Promise<PublicProduct[]> => {
    if (slugs.length === 0) return [];
    const rows = await prisma.product.findMany({
      where: {
        slug: { in: [...slugs] },
        status: "PUBLISHED",
        moderationStatus: "APPROVED",
      },
      select: {
        id: true,
        name: true,
        slug: true,
        description: true,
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
          orderBy: { position: "asc" },
          take: 1,
        },
        createdAt: true,
      },
    });
    const bySlug = new Map(rows.map((row) => [row.slug, row as unknown as PublicProduct]));
    return slugs.map((slug) => bySlug.get(slug)).filter((row): row is PublicProduct => Boolean(row));
  });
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
        herodropSku: true,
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
          orderBy: { position: "asc" },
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

/**
 * The header's category row, cached in the process for a minute.
 *
 * The root layout renders this on every request, and reading it live meant one
 * database round trip in front of every dynamically rendered page: the listing,
 * the cart, checkout, the sign-in form. Measured on the deployed build that was
 * about 0.75s of time-to-first-byte on all of them, paid by every visitor, for
 * a list of six category names that changes a few times a year.
 *
 * A minute of staleness on a nav row is invisible; three quarters of a second
 * in front of checkout is not. A failed read keeps the last good list rather
 * than blanking the nav.
 */
const NAV_TTL_MS = 60_000;

export interface NavCategory {
  name: string;
  slug: string;
}

let navCategoriesCache: { at: number; data: NavCategory[] } | null = null;

export async function listNavCategories(): Promise<NavCategory[]> {
  const now = Date.now();
  if (navCategoriesCache && now - navCategoriesCache.at < NAV_TTL_MS) {
    return navCategoriesCache.data;
  }

  const result = await safeQuery(() =>
    prisma.category.findMany({
      where: { isActive: true },
      orderBy: { position: "asc" },
      select: { name: true, slug: true },
    }),
  );

  if (!result.ok) return navCategoriesCache?.data ?? [];

  const data = result.data
    .filter((c) => c.name.trim().length > 0)
    .slice(0, 6);
  navCategoriesCache = { at: now, data };
  return data;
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
          orderBy: { position: "asc" },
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

/**
 * A product row that exists but is not public any more.
 *
 * Archived products are unpublished rather than deleted, so an old link to one
 * of them still has a page to land on: its own name, its photo, the rayon it
 * belonged to and the closest alternatives. The listing, the catalogue and the
 * sitemap never see it - this lookup is only for the product page's own
 * "no longer available" state.
 */
export function getArchivedProductBySlug(slug: string) {
  return safeQuery(() =>
    prisma.product.findFirst({
      where: { slug, NOT: { status: "PUBLISHED", moderationStatus: "APPROVED" } },
      select: {
        id: true,
        slug: true,
        name: true,
        description: true,
        brand: true,
        priceMinor: true,
        currency: true,
        condition: true,
        category: { select: { name: true, slug: true } },
        images: {
          select: { objectKey: true, altText: true },
          orderBy: { position: "asc" },
          take: 1,
        },
      },
    }),
  );
}
