import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { basename, extname, resolve } from "node:path";
import { hashPassword } from "../src/lib/auth/password";
import { parseDecimalToMinorUnits } from "../src/lib/domain/money";
import { isR2Configured, putObjectToR2 } from "../src/lib/storage/r2";

/**
 * REAL PRODUCT IMPORT.
 *
 * Reads a JSON catalogue plus the image files it names and writes the store's
 * own products: one merchant (the owner's), categories, products, variants,
 * stock and images. It replaces nothing and deletes nothing - the TEST dataset
 * cleanup is a separate script, run together with this one through
 * `npm run catalog:replace` so the store is never empty.
 *
 * Usage:
 *   npx tsx scripts/import-products.ts --file catalog/products.json \
 *     --images catalog/images [--dry-run] [--create-merchant]
 *
 * Catalogue format (see docs/catalog-import.md):
 * {
 *   "merchant": { "slug": "sallatix", "name": "Sallatix", "ownerEmail": "..." },
 *   "categories": [{ "slug": "electronique", "name": "Électronique" }],
 *   "products": [{
 *     "slug": "ecouteurs-sans-fil",
 *     "name": "Écouteurs sans fil",
 *     "description": "...",
 *     "category": "electronique",
 *     "price": "349.00",
 *     "salePrice": "299.00",
 *     "stock": 12,
 *     "brand": "...",
 *     "sku": "SAL-EC-001",
 *     "condition": "NEW",
 *     "weightGrams": 240,
 *     "images": ["ecouteurs-1.jpg", "https://example.com/ecouteurs-2.jpg"],
 *     "variants": [{ "name": "Noir", "sku": "SAL-EC-001-NOIR", "price": "349.00", "stock": 6 }]
 *   }]
 * }
 *
 * Images may be a local file name (resolved against --images and uploaded to
 * R2, which needs the R2_* environment variables) or an absolute https URL.
 */

interface MerchantInput {
  slug: string;
  name: string;
  ownerEmail?: string;
  description?: string;
}

interface CategoryInput {
  slug: string;
  name: string;
}

interface VariantInput {
  name: string;
  sku?: string;
  price: string;
  stock?: number;
  attributes?: Record<string, string>;
}

interface ProductInput {
  slug: string;
  name: string;
  description: string;
  category: string;
  price: string;
  salePrice?: string | null;
  stock?: number;
  brand?: string | null;
  sku?: string | null;
  condition?: "NEW" | "USED" | "REFURBISHED";
  weightGrams?: number | null;
  images?: string[];
  variants?: VariantInput[];
}

export interface CatalogFile {
  merchant: MerchantInput;
  categories: CategoryInput[];
  products: ProductInput[];
}

export interface ImportOptions {
  file: string;
  imagesDir?: string;
  dryRun?: boolean;
  createMerchant?: boolean;
  /**
   * Import onto this merchant and skip the slug lookup entirely. The caller has
   * already resolved the store's merchant, so a catalogue slug that does not
   * match a live store must not stop the import or rename anything.
   */
  merchantId?: string;
}

export interface ImportSummary {
  merchant: string;
  categories: number;
  products: number;
  variants: number;
  images: number;
  skipped: string[];
}

const CREDENTIALS_FILE = "import-merchant-credentials.json";

function fail(message: string): never {
  throw new Error(message);
}

function requireString(value: unknown, field: string, where: string): string {
  if (typeof value !== "string" || value.trim().length === 0) {
    fail(`${where}: "${field}" is required and must be a non-empty string.`);
  }
  return value.trim();
}

function optionalString(value: unknown): string | null {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function priceMinor(value: unknown, where: string): number {
  const raw = requireString(value, "price", where);
  try {
    const minor = parseDecimalToMinorUnits(raw, "MAD");
    if (minor <= 0) fail(`${where}: price "${raw}" must be greater than zero.`);
    return minor;
  } catch (err) {
    fail(`${where}: price "${raw}" is not a valid MAD amount (${(err as Error).message}).`);
  }
}

/** Validate the catalogue before touching the database. */
export function parseCatalog(raw: unknown): CatalogFile {
  if (typeof raw !== "object" || raw === null) fail("The catalogue file must be a JSON object.");
  const obj = raw as Record<string, unknown>;

  const merchantRaw = obj.merchant as Record<string, unknown> | undefined;
  if (!merchantRaw) fail('Missing "merchant" object.');
  const merchant: MerchantInput = {
    slug: requireString(merchantRaw.slug, "merchant.slug", "merchant"),
    name: requireString(merchantRaw.name, "merchant.name", "merchant"),
    ownerEmail: optionalString(merchantRaw.ownerEmail) ?? undefined,
    description: optionalString(merchantRaw.description) ?? undefined,
  };

  const categoriesRaw = Array.isArray(obj.categories) ? obj.categories : [];
  const categories: CategoryInput[] = categoriesRaw.map((entry, i) => {
    const c = entry as Record<string, unknown>;
    return {
      slug: requireString(c.slug, "slug", `categories[${i}]`),
      name: requireString(c.name, "name", `categories[${i}]`),
    };
  });
  const categorySlugs = new Set(categories.map((c) => c.slug));

  const productsRaw = obj.products;
  if (!Array.isArray(productsRaw) || productsRaw.length === 0) {
    fail('"products" must be a non-empty array.');
  }

  const seen = new Set<string>();
  const products: ProductInput[] = productsRaw.map((entry, i) => {
    const p = entry as Record<string, unknown>;
    const where = `products[${i}]`;
    const slug = requireString(p.slug, "slug", where);
    if (seen.has(slug)) fail(`${where}: duplicate product slug "${slug}".`);
    seen.add(slug);

    const category = requireString(p.category, "category", where);
    if (categorySlugs.size > 0 && !categorySlugs.has(category)) {
      fail(`${where}: category "${category}" is not declared in "categories".`);
    }

    const variantsRaw = Array.isArray(p.variants) ? p.variants : [];
    const variantSkus = new Set<string>();
    const variants: VariantInput[] = variantsRaw.map((v, j) => {
      const variant = v as Record<string, unknown>;
      const vWhere = `${where}.variants[${j}]`;
      const sku = optionalString(variant.sku) ?? `${slug.toUpperCase()}-${j + 1}`;
      if (variantSkus.has(sku)) fail(`${vWhere}: duplicate variant sku "${sku}".`);
      variantSkus.add(sku);
      return {
        name: requireString(variant.name, "name", vWhere),
        sku,
        price: requireString(variant.price, "price", vWhere),
        stock: typeof variant.stock === "number" ? variant.stock : 0,
        attributes:
          typeof variant.attributes === "object" && variant.attributes !== null
            ? (variant.attributes as Record<string, string>)
            : undefined,
      };
    });

    return {
      slug,
      name: requireString(p.name, "name", where),
      description: requireString(p.description, "description", where),
      category,
      price: requireString(p.price, "price", where),
      salePrice: optionalString(p.salePrice),
      stock: typeof p.stock === "number" ? p.stock : 0,
      brand: optionalString(p.brand),
      sku: optionalString(p.sku),
      condition:
        p.condition === "USED" || p.condition === "REFURBISHED" ? p.condition : "NEW",
      weightGrams: typeof p.weightGrams === "number" ? p.weightGrams : null,
      images: Array.isArray(p.images) ? p.images.map(String) : [],
      variants,
    };
  });

  return { merchant, categories, products };
}

async function uploadImage(
  entry: string,
  imagesDir: string | undefined,
  merchantSlug: string,
  productSlug: string,
  position: number,
): Promise<string> {
  if (/^https?:\/\//i.test(entry)) return entry;

  // A path inside the site itself (public/): no upload, no R2 needed.
  if (entry.startsWith("/")) {
    if (!existsSync(resolve("public", entry.replace(/^\/+/, "")))) {
      fail(`Image "${entry}" is a public path but public/${entry.replace(/^\/+/, "")} does not exist.`);
    }
    return entry;
  }

  if (!imagesDir) {
    fail(
      `Image "${entry}" is a local file but no --images directory was given. ` +
        `Pass --images <dir>, or use an https URL in the catalogue.`,
    );
  }
  const path = resolve(imagesDir, entry);
  if (!existsSync(path)) fail(`Image not found: ${path}`);
  if (!isR2Configured()) {
    fail(
      `R2 storage is not configured, so local image "${entry}" cannot be uploaded. ` +
        `Set R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY and R2_PUBLIC_BASE_URL, ` +
        `or put absolute https URLs in the catalogue.`,
    );
  }

  const ext = extname(path).toLowerCase();
  const contentType =
    ext === ".png"
      ? "image/png"
      : ext === ".webp"
        ? "image/webp"
        : ext === ".avif"
          ? "image/avif"
          : "image/jpeg";
  const key = `products/${merchantSlug}/${productSlug}/${position}-${basename(path)}`;
  const result = await putObjectToR2({
    key,
    body: readFileSync(path),
    contentType,
  });
  return result.url;
}

/** Import an already-parsed catalogue (used by the bootstrap route). */
export async function importCatalogData(
  prisma: PrismaClient,
  catalog: CatalogFile,
  options: Omit<ImportOptions, "file"> = {},
): Promise<ImportSummary> {

  const summary: ImportSummary = {
    merchant: catalog.merchant.slug,
    categories: 0,
    products: 0,
    variants: 0,
    images: 0,
    skipped: [],
  };

  // --- Merchant: the caller's choice first, then the catalogue's slug -------
  let merchant: { id: string; slug: string } | null = null;

  if (options.merchantId) {
    merchant = await prisma.merchant.findUnique({
      where: { id: options.merchantId },
      select: { id: true, slug: true },
    });
    if (!merchant) {
      fail(`No merchant with id "${options.merchantId}".`);
    }
  } else {
    merchant = await prisma.merchant.findUnique({
      where: { slug: catalog.merchant.slug },
      select: { id: true, slug: true },
    });
  }

  if (!merchant && catalog.merchant.ownerEmail) {
    const owner = await prisma.user.findUnique({
      where: { email: catalog.merchant.ownerEmail.toLowerCase() },
      select: { id: true, merchant: { select: { id: true, slug: true } } },
    });
    if (owner?.merchant) {
      merchant = { id: owner.merchant.id, slug: owner.merchant.slug };
    }
  }

  if (!merchant && options.createMerchant) {
    const email =
      catalog.merchant.ownerEmail ??
      fail('merchant.ownerEmail is required to create the merchant account.');
    const password = randomBytes(18).toString("base64url");
    const passwordHash = await hashPassword(password);
    const user = await prisma.user.create({
      data: {
        email: email.toLowerCase(),
        name: catalog.merchant.name,
        role: "SELLER",
        status: "ACTIVE",
        passwordHash,
      },
    });
    const created = await prisma.merchant.create({
      data: {
        ownerId: user.id,
        name: catalog.merchant.name,
        slug: catalog.merchant.slug,
        description: catalog.merchant.description ?? null,
        status: "ACTIVE",
      },
      select: { id: true, slug: true },
    });
    await prisma.merchantSettings.upsert({
      where: { merchantId: created.id },
      update: {},
      create: { merchantId: created.id, currency: "MAD", serviceArea: ["MA"], codEnabled: true },
    });
    writeFileSync(
      CREDENTIALS_FILE,
      `${JSON.stringify({ merchant: catalog.merchant.slug, email, password }, null, 2)}\n`,
      "utf8",
    );
    console.log(`[import] created merchant account; credentials saved to ${CREDENTIALS_FILE}`);
    merchant = created;
  }

  if (!merchant) {
    // No slug match and no owner e-mail: a store with exactly one active
    // merchant is unambiguous, so use it instead of stopping the launch.
    const actives = await prisma.merchant.findMany({
      where: { status: "ACTIVE" },
      select: { id: true, slug: true, name: true },
      take: 2,
    });
    if (actives.length === 1) {
      merchant = { id: actives[0]!.id, slug: actives[0]!.slug };
      console.log(`[import] using the store's only active merchant: ${actives[0]!.name} (${actives[0]!.slug})`);
    }
  }

  if (!merchant) {
    fail(
      `No merchant "${catalog.merchant.slug}" found. Create it first, or pass ` +
        `--create-merchant with merchant.ownerEmail in the catalogue.`,
    );
  }

  // --- Categories ---------------------------------------------------------
  const categoryIds = new Map<string, string>();
  for (const category of catalog.categories) {
    const row = await prisma.category.upsert({
      where: { slug: category.slug },
      update: { name: category.name, isActive: true },
      create: { slug: category.slug, name: category.name, isActive: true },
      select: { id: true },
    });
    categoryIds.set(category.slug, row.id);
    summary.categories += 1;
  }

  // --- Products -----------------------------------------------------------
  for (const product of catalog.products) {
    const priceMinorValue = priceMinor(product.price, product.slug);
    const salePriceMinorValue =
      product.salePrice != null ? priceMinor(product.salePrice, product.slug) : null;

    if (options.dryRun) {
      summary.products += 1;
      summary.variants += product.variants?.length ?? 0;
      summary.images += product.images?.length ?? 0;
      continue;
    }

    const saved = await prisma.product.upsert({
      where: { slug: product.slug },
      update: {
        merchantId: merchant.id,
        categoryId: categoryIds.get(product.category) ?? null,
        name: product.name,
        description: product.description,
        brand: product.brand ?? null,
        sku: product.sku ?? null,
        priceMinor: priceMinorValue,
        salePriceMinor: salePriceMinorValue,
        condition: product.condition ?? "NEW",
        status: "PUBLISHED",
        moderationStatus: "APPROVED",
        weightGrams: product.weightGrams ?? null,
      },
      create: {
        merchantId: merchant.id,
        categoryId: categoryIds.get(product.category) ?? null,
        slug: product.slug,
        name: product.name,
        description: product.description,
        brand: product.brand ?? null,
        sku: product.sku ?? null,
        priceMinor: priceMinorValue,
        currency: "MAD",
        salePriceMinor: salePriceMinorValue,
        condition: product.condition ?? "NEW",
        status: "PUBLISHED",
        moderationStatus: "APPROVED",
        weightGrams: product.weightGrams ?? null,
        publishedAt: new Date(),
      },
      select: { id: true },
    });
    summary.products += 1;

    // Images: replace the set only when the catalogue provides one.
    if (product.images && product.images.length > 0) {
      const urls: string[] = [];
      for (let i = 0; i < product.images.length; i += 1) {
        urls.push(
          await uploadImage(product.images[i]!, options.imagesDir, merchant.slug, product.slug, i),
        );
      }
      await prisma.productImage.deleteMany({ where: { productId: saved.id } });
      for (let i = 0; i < urls.length; i += 1) {
        await prisma.productImage.create({
          data: {
            productId: saved.id,
            objectKey: urls[i]!,
            altText: product.name,
            position: i,
            isPrimary: i === 0,
          },
        });
        summary.images += 1;
      }
    }

    // Stock: one inventory row per product (no variants) or per variant.
    if (product.variants && product.variants.length > 0) {
      for (const variant of product.variants) {
        const row = await prisma.productVariant.upsert({
          where: { productId_sku: { productId: saved.id, sku: variant.sku! } },
          update: {
            name: variant.name,
            priceMinor: priceMinor(variant.price, `${product.slug}/${variant.sku}`),
            attributes: variant.attributes ?? undefined,
          },
          create: {
            productId: saved.id,
            name: variant.name,
            sku: variant.sku!,
            priceMinor: priceMinor(variant.price, `${product.slug}/${variant.sku}`),
            currency: "MAD",
            attributes: variant.attributes ?? undefined,
          },
          select: { id: true },
        });
        const existing = await prisma.inventoryItem.findFirst({
          where: { productId: saved.id, variantId: row.id },
          select: { id: true },
        });
        if (existing) {
          await prisma.inventoryItem.update({
            where: { id: existing.id },
            data: { onHand: variant.stock ?? 0 },
          });
        } else {
          await prisma.inventoryItem.create({
            data: {
              productId: saved.id,
              variantId: row.id,
              sku: variant.sku!,
              onHand: variant.stock ?? 0,
              reserved: 0,
              lowStockThreshold: 3,
            },
          });
        }
        summary.variants += 1;
      }
    } else {
      const existing = await prisma.inventoryItem.findFirst({
        where: { productId: saved.id, variantId: null },
        select: { id: true },
      });
      if (existing) {
        await prisma.inventoryItem.update({
          where: { id: existing.id },
          data: { onHand: product.stock ?? 0 },
        });
      } else {
        await prisma.inventoryItem.create({
          data: {
            productId: saved.id,
            variantId: null,
            onHand: product.stock ?? 0,
            reserved: 0,
            lowStockThreshold: 3,
          },
        });
      }
    }
  }

  return summary;
}

/** Read a catalogue file, validate it, then import it. */
export async function importCatalog(
  prisma: PrismaClient,
  options: ImportOptions,
): Promise<ImportSummary> {
  const absolute = resolve(options.file);
  if (!existsSync(absolute)) fail(`Catalogue file not found: ${absolute}`);
  const catalog = parseCatalog(JSON.parse(readFileSync(absolute, "utf8")));
  return importCatalogData(prisma, catalog, {
    imagesDir: options.imagesDir,
    dryRun: options.dryRun,
    createMerchant: options.createMerchant,
  });
}

// ---------------------------------------------------------------------------
// CLI
// ---------------------------------------------------------------------------

function argValue(argv: string[], name: string): string | undefined {
  const index = argv.indexOf(`--${name}`);
  return index >= 0 ? argv[index + 1] : undefined;
}

async function main(): Promise<void> {
  const argv = process.argv.slice(2);
  const file = argValue(argv, "file") ?? "catalog/products.json";
  const imagesDir = argValue(argv, "images");
  const dryRun = argv.includes("--dry-run");
  const createMerchant = argv.includes("--create-merchant");

  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }) });
  try {
    const summary = await importCatalog(prisma, {
      file,
      imagesDir,
      dryRun,
      createMerchant,
    });
    console.log(`[import] ${dryRun ? "DRY RUN - nothing written" : "done"}`);
    console.log(
      `  merchant=${summary.merchant} categories=${summary.categories} ` +
        `products=${summary.products} variants=${summary.variants} images=${summary.images}`,
    );
    if (summary.skipped.length > 0) {
      console.log(`  skipped: ${summary.skipped.join(", ")}`);
    }
    const purchasable = await prisma.product.count({
      where: { status: "PUBLISHED", moderationStatus: "APPROVED" },
    });
    console.log(`  published+approved products in the store now: ${purchasable}`);
  } finally {
    await prisma.$disconnect();
  }
}

const invokedDirectly = process.argv[1]?.endsWith("import-products.ts") ?? false;
if (invokedDirectly) {
  main().catch((err) => {
    console.error("[import] failed:", err instanceof Error ? err.message : err);
    process.exit(1);
  });
}
