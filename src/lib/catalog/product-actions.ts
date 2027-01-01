/**
 * Server Actions for seller product management.
 *
 * Every action re-checks authentication and merchant ownership server-side. A
 * seller can only create products under their own merchant id; the client never
 * supplies the merchant id.
 */
"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { revalidateCatalogue } from "./revalidate";
import { prisma } from "@/lib/db";
import { getAuthContext } from "@/lib/auth/authorize";
import { getSellerMerchant } from "@/lib/auth/seller";
import { writeAuditLog } from "@/lib/auth/audit";
import { FALLBACK_SLUG_BASE, randomSlugSuffix, slugify } from "@/lib/slug";
import { parseDecimalToMinorUnits } from "@/lib/domain/money";
import { validateProductInput } from "./product-validation";

export interface ProductFormState {
  error?: string;
  errors?: Record<string, string>;
}

interface VariantInput {
  name: string;
  priceMinor: number | null;
  attributes: Record<string, string>;
}

/** Build variants from parallel FormData arrays (variantColor[], etc.). */
function parseVariantInputs(
  formData: FormData,
  currency: string,
): VariantInput[] {
  const get = (name: string) => formData.getAll(name).map((v) => String(v).trim());
  const colors = get("variantColor");
  const sizes = get("variantSize");
  const thicknesses = get("variantThickness");
  const lengths = get("variantLength");
  const prices = get("variantPrice");

  const count = Math.max(
    colors.length,
    sizes.length,
    thicknesses.length,
    lengths.length,
    prices.length,
  );

  const variants: VariantInput[] = [];
  for (let i = 0; i < count; i++) {
    const color = colors[i] ?? "";
    const size = sizes[i] ?? "";
    const thickness = thicknesses[i] ?? "";
    const length = lengths[i] ?? "";
    const priceRaw = prices[i] ?? "";

    const attributes: Record<string, string> = {};
    if (color) attributes.color = color;
    if (size) attributes.size = size;
    if (thickness) attributes.thickness = thickness;
    if (length) attributes.length = length;

    if (Object.keys(attributes).length === 0 && !priceRaw) continue;

    const name =
      [color, size, thickness, length].filter(Boolean).join(" / ") ||
      `Option ${variants.length + 1}`;

    let priceMinor: number | null = null;
    if (priceRaw) {
      try {
        priceMinor = parseDecimalToMinorUnits(priceRaw, currency);
        if (priceMinor <= 0) priceMinor = null;
      } catch {
        priceMinor = null;
      }
    }

    variants.push({ name, priceMinor, attributes });
  }

  return variants;
}

export async function createProductAction(
  _prev: ProductFormState,
  formData: FormData,
): Promise<ProductFormState> {
  const ctx = await getAuthContext();
  if (!ctx) return { error: "You must be signed in to create a product." };

  const merchant = await getSellerMerchant(ctx.userId);
  if (!merchant) {
    return { error: "You do not have an active merchant account." };
  }

  const validation = validateProductInput({
    name: String(formData.get("name") ?? ""),
    description: String(formData.get("description") ?? ""),
    brand: String(formData.get("brand") ?? ""),
    price: String(formData.get("price") ?? ""),
    salePrice: String(formData.get("salePrice") ?? ""),
    currency: String(formData.get("currency") ?? "MAD"),
    categoryId: formData.get("categoryId")
      ? String(formData.get("categoryId"))
      : null,
    condition: String(formData.get("condition") ?? "NEW"),
    sku: String(formData.get("sku") ?? ""),
    herodropSku: String(formData.get("herodropSku") ?? ""),
    stock: String(formData.get("stock") ?? ""),
    weightGrams: String(formData.get("weightGrams") ?? ""),
    deliveryFee: String(formData.get("deliveryFee") ?? ""),
    lengthCm: String(formData.get("lengthCm") ?? ""),
    widthCm: String(formData.get("widthCm") ?? ""),
    heightCm: String(formData.get("heightCm") ?? ""),
    publish: formData.get("publish") === "true",
  });

  if (!validation.ok) {
    return { errors: validation.errors };
  }

  // Generate a unique slug server-side.
  const base = slugify(validation.data.name) || FALLBACK_SLUG_BASE;
  let slug = base;
  let attempts = 0;
  while (await prisma.product.findUnique({ where: { slug } })) {
    slug = `${base}-${randomSlugSuffix()}`;
    attempts += 1;
    if (attempts > 5) break;
  }

  const d = validation.data;
  const imageUrl = String(formData.get("imageUrl") ?? "").trim();
  const uploadedUrls = formData
    .getAll("imageUrls")
    .map((v) => String(v).trim())
    .filter(Boolean)
    .slice(0, 10);

  if (uploadedUrls.length === 0 && !imageUrl) {
    return { errors: { images: "At least one product image is required." } };
  }

  const variants = parseVariantInputs(formData, d.currency);

  try {
    const product = await prisma.$transaction(async (tx) => {
      const p = await tx.product.create({
        data: {
          merchantId: merchant.id,
          name: d.name,
          slug,
          description: d.description,
          brand: d.brand,
          priceMinor: d.priceMinor,
          salePriceMinor: d.salePriceMinor,
          deliveryFeeMinor: d.deliveryFeeMinor,
          currency: d.currency,
          categoryId: d.categoryId,
          condition: d.condition,
          sku: d.sku,
          herodropSku: d.herodropSku,
          weightGrams: d.weightGrams,
          lengthCm: d.lengthCm,
          widthCm: d.widthCm,
          heightCm: d.heightCm,
          status: d.status,
          // The only path that creates a product is the store owner's dashboard
          // (getSellerMerchant looks the merchant up by ownerId, so ownership is
          // proven before this line runs). A solo seller approving their own
          // products in the admin queue is a trap, not a control: their products
          // go live immediately. Anything created by someone else still has to
          // be moderated.
          moderationStatus: "APPROVED",
        },
      });

      await tx.inventoryItem.create({
        data: {
          productId: p.id,
          sku: d.sku,
          onHand: d.stock,
          reserved: 0,
          lowStockThreshold: 5,
        },
      });

      const imageUrls = uploadedUrls.length > 0 ? uploadedUrls : [imageUrl];

      for (const [i, url] of imageUrls.entries()) {
        await tx.productImage.create({
          data: {
            productId: p.id,
            objectKey: url,
            altText: d.name,
            position: i,
            isPrimary: i === 0,
          },
        });
      }

      for (const [i, v] of variants.entries()) {
        await tx.productVariant.create({
          data: {
            productId: p.id,
            name: v.name,
            priceMinor: v.priceMinor ?? d.priceMinor,
            currency: d.currency,
            attributes: v.attributes,
            position: i,
          },
        });
      }

      return p;
    });

    await writeAuditLog({
      actorId: ctx.userId,
      action: "PRODUCT_CREATED",
      entityType: "Product",
      entityId: product.id,
      metadata: { slug, merchantId: merchant.id },
    });
  } catch {
    return { error: "Could not save the product. Please try again." };
  }

  // A product that just went live carries a price into the home pages, the
  // rayons and the listing, not only into its own page.
  revalidateCatalogue(slug);
  revalidatePath("/dashboard/products");
  redirect("/dashboard/products");
}

/** Statuses a seller may set on an existing product. */
const EDITABLE_STATUSES = ["DRAFT", "PUBLISHED", "ARCHIVED"] as const;
type EditableStatus = (typeof EDITABLE_STATUSES)[number];

function parseStatus(raw: FormDataEntryValue | null): EditableStatus {
  const value = String(raw ?? "").toUpperCase();
  return (EDITABLE_STATUSES as readonly string[]).includes(value)
    ? (value as EditableStatus)
    : "DRAFT";
}

/**
 * Edit an existing product (seller-owned only).
 *
 * Everything a buyer sees can be corrected here: name, description, brand, SKU,
 * price, sale price, delivery fee, condition, category, dimensions and the
 * published state. Images are additive — uploaded images are appended to the
 * existing gallery instead of replacing it, so a seller can never lose the
 * cover image by saving the form.
 *
 * The slug is deliberately left alone: it is in every product URL, in every
 * link a buyer may have shared, and in the slug the "Buy now" checkout uses.
 * Stock is not edited here either; it has its own ledger-backed control on the
 * products list (setStockAction).
 */
export async function updateProductAction(
  _prev: ProductFormState,
  formData: FormData,
): Promise<ProductFormState> {
  const ctx = await getAuthContext();
  if (!ctx) return { error: "You must be signed in." };

  const merchant = await getSellerMerchant(ctx.userId);
  if (!merchant) return { error: "You do not have an active merchant account." };

  const productId = String(formData.get("productId") ?? "");
  const existing = await prisma.product.findFirst({
    where: { id: productId, merchantId: merchant.id },
    select: {
      id: true,
      slug: true,
      moderationStatus: true,
      images: { select: { id: true } },
    },
  });
  if (!existing) return { error: "Product not found." };

  const status = parseStatus(formData.get("status"));
  const validation = validateProductInput({
    name: String(formData.get("name") ?? ""),
    description: String(formData.get("description") ?? ""),
    brand: String(formData.get("brand") ?? ""),
    price: String(formData.get("price") ?? ""),
    salePrice: String(formData.get("salePrice") ?? ""),
    currency: String(formData.get("currency") ?? "MAD"),
    categoryId: formData.get("categoryId")
      ? String(formData.get("categoryId"))
      : null,
    condition: String(formData.get("condition") ?? "NEW"),
    sku: String(formData.get("sku") ?? ""),
    herodropSku: String(formData.get("herodropSku") ?? ""),
    stock: "",
    weightGrams: String(formData.get("weightGrams") ?? ""),
    deliveryFee: String(formData.get("deliveryFee") ?? ""),
    lengthCm: String(formData.get("lengthCm") ?? ""),
    widthCm: String(formData.get("widthCm") ?? ""),
    heightCm: String(formData.get("heightCm") ?? ""),
    publish: status === "PUBLISHED",
  }, { requireDescription: false });
  if (!validation.ok) return { errors: validation.errors };
  const d = validation.data;

  const imageUrl = String(formData.get("imageUrl") ?? "").trim();
  const uploadedUrls = formData
    .getAll("imageUrls")
    .map((v) => String(v).trim())
    .filter(Boolean)
    .slice(0, 10);
  const addedImageUrls = uploadedUrls.length > 0 ? uploadedUrls : imageUrl ? [imageUrl] : [];

  try {
    await prisma.$transaction(async (tx) => {
      await tx.product.update({
        where: { id: existing.id },
        data: {
          name: d.name,
          description: d.description,
          brand: d.brand,
          sku: d.sku,
          herodropSku: d.herodropSku,
          priceMinor: d.priceMinor,
          salePriceMinor: d.salePriceMinor,
          deliveryFeeMinor: d.deliveryFeeMinor,
          currency: d.currency,
          categoryId: d.categoryId,
          condition: d.condition,
          weightGrams: d.weightGrams,
          lengthCm: d.lengthCm,
          widthCm: d.widthCm,
          heightCm: d.heightCm,
          status,
        },
      });

      // Publishing an owner's product must not leave it stuck behind a
      // moderation record that nobody else will ever review.
      if (status === "PUBLISHED" && existing.moderationStatus !== "APPROVED") {
        await tx.product.update({
          where: { id: existing.id },
          data: { moderationStatus: "APPROVED" },
        });
      }

      if (addedImageUrls.length > 0) {
        const start = existing.images.length;
        for (const [i, url] of addedImageUrls.entries()) {
          await tx.productImage.create({
            data: {
              productId: existing.id,
              objectKey: url,
              altText: d.name,
              position: start + i,
              // The first image of a product without any gallery is the cover.
              isPrimary: start === 0 && i === 0,
            },
          });
        }
      }
    });
  } catch {
    return { error: "Could not save the product. Please try again." };
  }

  await writeAuditLog({
    actorId: ctx.userId,
    action: "PRODUCT_UPDATED",
    entityType: "Product",
    entityId: existing.id,
    metadata: { slug: existing.slug, merchantId: merchant.id, status },
  });

  // A save can change the price, so it refreshes every surface that shows one:
  // the product's own page in both languages, the two home pages, the rayons,
  // the listing and the sitemap. Refreshing only the product page is what left
  // the home page advertising the old price for up to five minutes after a
  // seller changed it.
  revalidateCatalogue(existing.slug);
  revalidatePath("/dashboard/products");
  redirect("/dashboard/products");
}

/**
 * Archive a product: the seller's delete.
 *
 * A hard delete is not offered because an order line references its product
 * (OrderItem.product is onDelete: Restrict) and because a seller's sales
 * history must keep the name and price it sold at. Archiving takes the product
 * out of the storefront and out of the cart flow immediately, keeps its history
 * intact, and is reversible from the edit form.
 */
export async function archiveProductAction(
  _prev: ProductFormState,
  formData: FormData,
): Promise<ProductFormState> {
  const ctx = await getAuthContext();
  if (!ctx) return { error: "You must be signed in." };

  const merchant = await getSellerMerchant(ctx.userId);
  if (!merchant) return { error: "You do not have an active merchant account." };

  const productId = String(formData.get("productId") ?? "");
  const product = await prisma.product.findFirst({
    where: { id: productId, merchantId: merchant.id },
    select: { id: true, slug: true, status: true },
  });
  if (!product) return { error: "Product not found." };
  if (product.status === "ARCHIVED") {
    return { error: "This product is already archived." };
  }

  try {
    await prisma.product.update({
      where: { id: product.id },
      data: { status: "ARCHIVED" },
    });
  } catch {
    return { error: "Could not archive the product. Please try again." };
  }

  await writeAuditLog({
    actorId: ctx.userId,
    action: "PRODUCT_ARCHIVED",
    entityType: "Product",
    entityId: product.id,
    metadata: { slug: product.slug, merchantId: merchant.id },
  });

  // A product that leaves the catalogue has to leave every view of it, in both
  // languages: the homepages, the listings, its own page and the sitemap. Doing
  // only the French path left the Arabic homepage showing the archived card and
  // the sitemap listing a URL that no longer exists.
  revalidateCatalogue(product.slug);
  revalidatePath("/dashboard/products");
  redirect("/dashboard/products");
}
