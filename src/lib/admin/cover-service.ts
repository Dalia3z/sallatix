/**
 * Product cover (primary image) service.
 *
 * The storefront shows the gallery row flagged `isPrimary` as the product's
 * cover. Nothing else in the app was able to move that flag: the seller upload
 * control only appends rows (the first one stays primary), and the admin had no
 * control at all. This module is the single write path for it, and it moves the
 * flag and nothing else — no objectKey changes, no position changes, no
 * deletions — so every cover change is reversible by setting the old image back.
 */
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { writeAuditLog } from "@/lib/auth/audit";

export interface ProductImageForAdmin {
  id: string;
  objectKey: string;
  altText: string | null;
  position: number;
  isPrimary: boolean;
}

export interface ProductCoverView {
  id: string;
  name: string;
  slug: string;
  categorySlug: string | null;
  images: ProductImageForAdmin[];
}

/** Read a product's gallery for the admin cover control (cover first). */
export async function getProductCoverView(
  productId: string,
): Promise<ProductCoverView | null> {
  const product = await prisma.product.findUnique({
    where: { id: productId },
    select: {
      id: true,
      name: true,
      slug: true,
      category: { select: { slug: true } },
      images: {
        select: {
          id: true,
          objectKey: true,
          altText: true,
          position: true,
          isPrimary: true,
        },
        orderBy: [{ isPrimary: "desc" }, { position: "asc" }],
      },
    },
  });
  if (!product) return null;
  return {
    id: product.id,
    name: product.name,
    slug: product.slug,
    categorySlug: product.category?.slug ?? null,
    images: product.images,
  };
}

export type SetCoverResult =
  | {
      ok: true;
      changed: boolean;
      productId: string;
      slug: string;
      previousKey: string | null;
      newKey: string;
    }
  | { ok: false; error: string };

/**
 * Make one gallery image of a product the cover.
 *
 * The target must already belong to that product; the caller passes an image id
 * that the admin page rendered, and the product id from the route. Both are
 * checked here rather than trusted. Clearing the other rows and setting the
 * chosen one happen in one transaction, so a product never ends up with two
 * primaries or none.
 */
export async function setProductCover(options: {
  productId: string;
  imageId: string;
  actorId: string;
}): Promise<SetCoverResult> {
  const { productId, imageId, actorId } = options;

  const product = await prisma.product.findUnique({
    where: { id: productId },
    select: {
      id: true,
      slug: true,
      category: { select: { slug: true } },
      images: { select: { id: true, objectKey: true, isPrimary: true } },
    },
  });
  if (!product) return { ok: false, error: "Product not found." };

  const target = product.images.find((image) => image.id === imageId);
  if (!target) {
    return { ok: false, error: "That image is not in this product's gallery." };
  }

  const previous = product.images.find((image) => image.isPrimary) ?? null;
  if (previous && previous.id === target.id) {
    return {
      ok: true,
      changed: false,
      productId: product.id,
      slug: product.slug,
      previousKey: previous.objectKey,
      newKey: target.objectKey,
    };
  }

  await prisma.$transaction([
    prisma.productImage.updateMany({
      where: { productId: product.id, isPrimary: true, NOT: { id: target.id } },
      data: { isPrimary: false },
    }),
    prisma.productImage.update({
      where: { id: target.id },
      data: { isPrimary: true },
    }),
  ]);

  // Product pages and the listing surfaces are cached (ISR), so the swap has to
  // invalidate them or the old cover keeps being served.
  revalidatePath(`/products/${product.slug}`);
  revalidatePath("/products");
  revalidatePath("/");
  if (product.category?.slug) {
    revalidatePath(`/categories/${product.category.slug}`);
  }

  await writeAuditLog({
    actorId,
    action: "PRODUCT_COVER_CHANGED",
    entityType: "Product",
    entityId: product.id,
    metadata: {
      fromObjectKey: previous?.objectKey ?? null,
      toObjectKey: target.objectKey,
    },
  });

  return {
    ok: true,
    changed: true,
    productId: product.id,
    slug: product.slug,
    previousKey: previous?.objectKey ?? null,
    newKey: target.objectKey,
  };
}
