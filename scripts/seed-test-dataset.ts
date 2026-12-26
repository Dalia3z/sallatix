import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { hashPassword } from "../src/lib/auth/password";
import { verifyDevBranch } from "./dataset-guard";

/**
 * SALLATIX TEST DATASET SEED (50 products).
 *
 * Creates a fully synthetic, clearly-marked dataset for testing marketplace
 * functionality. Every record is marked with reserved, non-real identifiers:
 *   - users:      `*@example.test` (RFC 2606 reserved TLD)
 *   - merchants:  slug prefix `test-`, name prefix `TEST `
 *   - categories: slug prefix `test-`
 *   - products:   slug prefix `test-`, sku prefix `TEST-`
 *   - variants:   sku prefix `TEST-`
 *
 * The script is idempotent (upserts keyed by unique email/slug/sku) and only
 * ever targets the Neon dev branch (enforced by verifyDevBranch).
 *
 * It does NOT create orders/payments/settlements/shipments, does NOT touch the
 * Super Admin or any other existing user, and does NOT modify the schema.
 *
 * Usage (dev branch env must be active):
 *   npx tsx scripts/seed-test-dataset.ts
 *
 * Passwords are generated once, written to the git-ignored
 * `test-dataset-credentials.json`, and NEVER printed to the console.
 */

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }) });

const CREDENTIALS_FILE = "test-dataset-credentials.json";

type CategoryKey = "electronics" | "home" | "fashion" | "beauty" | "sports";

const CATEGORIES: Array<{ key: CategoryKey; name: string; slug: string }> = [
  { key: "electronics", name: "Electronics & Accessories", slug: "test-electronics" },
  { key: "home", name: "Home & Kitchen", slug: "test-home-kitchen" },
  { key: "fashion", name: "Fashion & Clothing", slug: "test-fashion" },
  { key: "beauty", name: "Beauty & Personal Care", slug: "test-beauty" },
  { key: "sports", name: "Sports & Musical Instruments", slug: "test-sports" },
];

const SELLERS = [
  { email: "seller01@example.test", name: "TEST Atlas Bazaar", slug: "test-atlas-bazaar" },
  { email: "seller02@example.test", name: "TEST Marrakech Souk", slug: "test-marrakech-souk" },
  { email: "seller03@example.test", name: "TEST Casablanca Trade", slug: "test-casablanca-trade" },
  { email: "seller04@example.test", name: "TEST Rabat Emporium", slug: "test-rabat-emporium" },
  { email: "seller05@example.test", name: "TEST Fes Market House", slug: "test-fes-market-house" },
];

const BUYERS = ["buyer01@example.test", "buyer02@example.test"];

interface VariantSeed {
  name: string;
  sku: string;
  priceMinor: number;
  onHand: number;
  attributes?: Record<string, string>;
}

interface ProductSeed {
  seller: number; // index into SELLERS (0..4)
  category: CategoryKey;
  name: string;
  slug: string;
  priceMinor: number;
  onHand: number;
  brand?: string;
  description?: string;
  salePriceMinor?: number;
  condition?: "NEW" | "USED" | "REFURBISHED";
  weightGrams?: number;
  attributes?: Array<[string, string]>;
  variants?: VariantSeed[];
}

function strongPassword(): string {
  return randomBytes(24).toString("base64url");
}

function loadCredentials(): Record<string, string> {
  if (!existsSync(CREDENTIALS_FILE)) return {};
  try {
    const parsed = JSON.parse(readFileSync(CREDENTIALS_FILE, "utf8")) as {
      accounts?: Record<string, string>;
    };
    return parsed.accounts ?? {};
  } catch {
    return {};
  }
}

function saveCredentials(accounts: Record<string, string>): void {
  const payload = {
    dataset: "sallatix-test-dataset",
    note: "Synthetic test accounts only (reserved @example.test emails). Safe to delete.",
    accounts,
  };
  writeFileSync(CREDENTIALS_FILE, `${JSON.stringify(payload, null, 2)}\n`, "utf8");
}

const PRODUCTS: ProductSeed[] = [
  // --- Seller 0: Atlas Bazaar ---
  { seller: 0, category: "electronics", name: "TEST USB-C 65W Fast Charger", slug: "test-usb-c-fast-charger", priceMinor: 1990, onHand: 120, brand: "VoltEdge", description: "GaN fast charger with dual USB-C ports and surge protection." },
  { seller: 0, category: "electronics", name: "TEST Wireless Earbuds Pro", slug: "test-wireless-earbuds-pro", priceMinor: 3490, onHand: 45, brand: "VoltEdge", description: "Bluetooth 5.3 earbuds with noise reduction and 30h battery.", variants: [
    { name: "Black", sku: "TEST-VE-EB-BLK", priceMinor: 3490, onHand: 20, attributes: { Color: "Black" } },
    { name: "White", sku: "TEST-VE-EB-WHT", priceMinor: 3490, onHand: 15, attributes: { Color: "White" } },
    { name: "Blue", sku: "TEST-VE-EB-BLU", priceMinor: 3690, onHand: 10, attributes: { Color: "Blue" } },
  ] },
  { seller: 0, category: "home", name: "TEST Stainless Electric Kettle 1.7L", slug: "test-electric-kettle", priceMinor: 2490, onHand: 60, brand: "AtlasHome", salePriceMinor: 2190, description: "Cordless stainless kettle with auto shut-off and dry-boil protection.", attributes: [["Capacity", "1.7L"], ["Material", "Stainless Steel"]] },
  { seller: 0, category: "home", name: "TEST Digital Kitchen Scale", slug: "test-digital-kitchen-scale", priceMinor: 1290, onHand: 8, brand: "AtlasHome", description: "Precision 5kg kitchen scale with tare function and LCD display.", attributes: [["Max Weight", "5kg"]] },
  { seller: 0, category: "fashion", name: "TEST Handcrafted Leather Wallet", slug: "test-leather-wallet", priceMinor: 1990, onHand: 80, brand: "AtlasLeather", description: "Full-grain leather bifold wallet with RFID protection.", variants: [
    { name: "Brown", sku: "TEST-AL-WL-BRN", priceMinor: 1990, onHand: 30, attributes: { Color: "Brown" } },
    { name: "Black", sku: "TEST-AL-WL-BLK", priceMinor: 1990, onHand: 30, attributes: { Color: "Black" } },
    { name: "Tan", sku: "TEST-AL-WL-TAN", priceMinor: 2190, onHand: 20, attributes: { Color: "Tan" } },
  ] },
  { seller: 0, category: "fashion", name: "TEST UV400 Sunglasses", slug: "test-uv400-sunglasses", priceMinor: 1490, onHand: 55, brand: "AtlasStyle", description: "Polarized UV400 sunglasses with lightweight acetate frame.", attributes: [["Protection", "UV400"]] },
  { seller: 0, category: "beauty", name: "TEST Ionic Hair Dryer 2000W", slug: "test-ionic-hair-dryer", priceMinor: 4490, onHand: 30, brand: "GlowPro", description: "Professional ionic hair dryer with 3 heat and 2 speed settings." },
  { seller: 0, category: "beauty", name: "TEST Rechargeable Electric Shaver", slug: "test-electric-shaver", priceMinor: 3990, onHand: 12, brand: "GlowPro", description: "Wet/dry electric shaver with pop-up trimmer and 60 min runtime." },
  { seller: 0, category: "sports", name: "TEST Resistance Bands Set (5 pcs)", slug: "test-resistance-bands-set", priceMinor: 890, onHand: 100, brand: "FitLine", description: "Set of five latex resistance bands with carry pouch.", attributes: [["Levels", "5"]] },
  { seller: 0, category: "sports", name: "TEST Non-Slip Yoga Mat", slug: "test-yoga-mat", priceMinor: 1290, onHand: 6, brand: "FitLine", description: "6mm TPE yoga mat with alignment lines and strap." },

  // --- Seller 1: Marrakech Souk ---
  { seller: 1, category: "electronics", name: "TEST LED Desk Lamp", slug: "test-led-desk-lamp", priceMinor: 1490, onHand: 90, brand: "Lumina", description: "Dimmable LED desk lamp with USB charging port." },
  { seller: 1, category: "electronics", name: "TEST Compact Bluetooth Keyboard", slug: "test-bluetooth-keyboard", priceMinor: 2790, onHand: 35, brand: "Lumina", description: "Low-profile Bluetooth keyboard compatible with tablets and phones." },
  { seller: 1, category: "home", name: "TEST Ceramic Tagine Pot 32cm", slug: "test-ceramic-tagine-pot", priceMinor: 2490, onHand: 40, brand: "MarrakechCraft", description: "Traditional hand-glazed ceramic tagine pot, 32cm.", variants: [
    { name: "Red", sku: "TEST-MC-TG-RED", priceMinor: 2490, onHand: 15, attributes: { Color: "Red" } },
    { name: "Blue", sku: "TEST-MC-TG-BLU", priceMinor: 2490, onHand: 15, attributes: { Color: "Blue" } },
    { name: "Green", sku: "TEST-MC-TG-GRN", priceMinor: 2690, onHand: 10, attributes: { Color: "Green" } },
  ] },
  { seller: 1, category: "home", name: "TEST Moroccan Tea Set (6 cups)", slug: "test-moroccan-tea-set", priceMinor: 1990, onHand: 55, brand: "MarrakechCraft", description: "Engraved Moroccan tea set with teapot and six glasses.", attributes: [["Pieces", "7"]] },
  { seller: 1, category: "fashion", name: "TEST Handwoven Wool Throw Blanket", slug: "test-wool-throw-blanket", priceMinor: 5990, onHand: 15, brand: "MarrakechCraft", description: "Handwoven wool throw blanket, 130x180cm.", variants: [
    { name: "Beige", sku: "TEST-MC-BL-BEI", priceMinor: 5990, onHand: 8, attributes: { Color: "Beige" } },
    { name: "Terracotta", sku: "TEST-MC-BL-TER", priceMinor: 6290, onHand: 7, attributes: { Color: "Terracotta" } },
  ] },
  { seller: 1, category: "fashion", name: "TEST Men's Cotton Djellaba", slug: "test-cotton-djellaba", priceMinor: 4990, onHand: 30, brand: "MarrakechCraft", description: "Lightweight cotton djellaba with hood and side pockets.", variants: [
    { name: "White", sku: "TEST-MC-DJ-WHT", priceMinor: 4990, onHand: 10, attributes: { Color: "White" } },
    { name: "Beige", sku: "TEST-MC-DJ-BEI", priceMinor: 4990, onHand: 10, attributes: { Color: "Beige" } },
    { name: "Grey", sku: "TEST-MC-DJ-GRY", priceMinor: 4990, onHand: 10, attributes: { Color: "Grey" } },
  ] },
  { seller: 1, category: "beauty", name: "TEST Ultrasonic Aroma Diffuser", slug: "test-aroma-diffuser", priceMinor: 2790, onHand: 35, brand: "Serenity", description: "500ml ultrasonic aroma diffuser with 7 LED colors." },
  { seller: 1, category: "beauty", name: "TEST Raw Shea Butter 250g", slug: "test-shea-butter", priceMinor: 990, onHand: 140, brand: "Serenity", description: "Unrefined raw shea butter for skin and hair." },
  { seller: 1, category: "sports", name: "TEST Rechargeable Camping Lantern", slug: "test-camping-lantern", priceMinor: 1690, onHand: 25, brand: "OutdoorX", description: "USB rechargeable camping lantern with 360° lighting." },
  { seller: 1, category: "sports", name: "TEST Foam Roller 45cm", slug: "test-foam-roller", priceMinor: 990, onHand: 4, brand: "FitLine", description: "High-density foam roller for muscle recovery." },

  // --- Seller 2: Casablanca Trade ---
  { seller: 2, category: "electronics", name: "TEST Noise-Cancelling Headphones", slug: "test-noise-cancelling-headphones", priceMinor: 11990, onHand: 14, brand: "SoundMax", description: "Over-ear active noise-cancelling headphones with 40h battery.", variants: [
    { name: "Black", sku: "TEST-SM-NC-BLK", priceMinor: 11990, onHand: 8, attributes: { Color: "Black" } },
    { name: "Silver", sku: "TEST-SM-NC-SIL", priceMinor: 12490, onHand: 6, attributes: { Color: "Silver" } },
  ] },
  { seller: 2, category: "electronics", name: "TEST Power Bank 20000mAh", slug: "test-power-bank-20000", priceMinor: 2490, onHand: 85, brand: "VoltEdge", condition: "REFURBISHED", description: "Refurbished 20000mAh power bank with dual USB-A and USB-C.", attributes: [["Capacity", "20000mAh"]] },
  { seller: 2, category: "home", name: "TEST Pressure Cooker 8L", slug: "test-pressure-cooker", priceMinor: 3490, onHand: 22, brand: "CasaHome", description: "8L aluminium pressure cooker with safety valve." },
  { seller: 2, category: "home", name: "TEST Woven Fabric Pendant Lamp", slug: "test-fabric-pendant-lamp", priceMinor: 3290, onHand: 20, brand: "CasaHome", description: "Handwoven fabric pendant lamp shade with cord set." },
  { seller: 2, category: "fashion", name: "TEST Embroidered Kaftan", slug: "test-embroidered-kaftan", priceMinor: 9990, onHand: 10, brand: "CasaStyle", description: "Embroidered evening kaftan in flowing viscose.", variants: [
    { name: "S", sku: "TEST-CS-KF-S", priceMinor: 9990, onHand: 4, attributes: { Size: "S" } },
    { name: "M", sku: "TEST-CS-KF-M", priceMinor: 9990, onHand: 3, attributes: { Size: "M" } },
    { name: "L", sku: "TEST-CS-KF-L", priceMinor: 10490, onHand: 3, attributes: { Size: "L" } },
  ] },
  { seller: 2, category: "fashion", name: "TEST Handcrafted Leather Bag", slug: "test-leather-bag", priceMinor: 7990, onHand: 8, brand: "CasaStyle", description: "Hand-stitched vegetable-tanned leather shoulder bag.", attributes: [["Material", "Veg-tan leather"]] },
  { seller: 2, category: "beauty", name: "TEST Oud Perfume 50ml", slug: "test-perfume-oud", priceMinor: 4990, onHand: 5, brand: "CasaScent", description: "Long-lasting oriental oud perfume, 50ml." },
  { seller: 2, category: "beauty", name: "TEST Silk Hair Wrap", slug: "test-silk-hair-wrap", priceMinor: 990, onHand: 70, brand: "CasaStyle", description: "Mulberry silk hair wrap to reduce frizz overnight." },
  { seller: 2, category: "sports", name: "TEST Football Size 5", slug: "test-football-size5", priceMinor: 1990, onHand: 60, brand: "SportZone", description: "Match-quality size 5 football with durable PU cover." },
  { seller: 2, category: "sports", name: "TEST Adjustable Dumbbell Set 20kg", slug: "test-dumbbell-set", priceMinor: 6990, onHand: 18, brand: "SportZone", description: "Adjustable dumbbell pair, 2x10kg with plates." },

  // --- Seller 3: Rabat Emporium ---
  { seller: 3, category: "electronics", name: "TEST Sonic Facial Cleansing Brush", slug: "test-sonic-cleansing-brush", priceMinor: 1790, onHand: 40, brand: "GlowPro", description: "Waterproof sonic facial brush with soft silicone bristles." },
  { seller: 3, category: "electronics", name: "TEST UV Nail Lamp 48W", slug: "test-uv-nail-lamp", priceMinor: 2290, onHand: 16, brand: "GlowPro", description: "48W UV/LED nail curing lamp with timer." },
  { seller: 3, category: "home", name: "TEST LED Vanity Mirror", slug: "test-led-vanity-mirror", priceMinor: 2690, onHand: 28, brand: "RabatHome", description: "Backlit LED vanity mirror with 3 light modes." },
  { seller: 3, category: "home", name: "TEST Turkish Cotton Towel Set", slug: "test-turkish-towel-set", priceMinor: 1990, onHand: 45, brand: "RabatHome", description: "Set of 4 absorbent Turkish cotton towels." },
  { seller: 3, category: "fashion", name: "TEST Microfiber Hair Turban", slug: "test-microfiber-hair-turban", priceMinor: 590, onHand: 130, brand: "RabatStyle", description: "Quick-dry microfiber hair turban wrap." },

  { seller: 3, category: "fashion", name: "TEST Silk Sleep Mask", slug: "test-silk-sleep-mask", priceMinor: 490, onHand: 95, brand: "RabatStyle", description: "Soft mulberry silk sleep mask with adjustable strap." },
  { seller: 3, category: "beauty", name: "TEST Pure Argan Oil 100ml", slug: "test-pure-argan-oil", priceMinor: 1990, onHand: 120, brand: "RabatBeauty", salePriceMinor: 1690, description: "Cold-pressed pure Moroccan argan oil, 100ml." },
  { seller: 3, category: "beauty", name: "TEST Moroccan Black Soap 1kg", slug: "test-moroccan-black-soap", priceMinor: 890, onHand: 200, brand: "RabatBeauty", description: "Traditional olive-based Moroccan black soap for hammam." },
  { seller: 3, category: "sports", name: "TEST Cork Yoga Blocks (2 pcs)", slug: "test-yoga-blocks", priceMinor: 690, onHand: 75, brand: "FitLine", description: "Pair of natural cork yoga blocks, 23x15x7.5cm." },
  { seller: 3, category: "sports", name: "TEST Speed Jump Rope", slug: "test-jump-rope", priceMinor: 490, onHand: 110, brand: "SportZone", description: "Adjustable steel speed jump rope with ball bearings." },

  // --- Seller 4: Fes Market House ---
  { seller: 4, category: "electronics", name: "TEST Smart Speaker Mini", slug: "test-smart-speaker-mini", priceMinor: 1990, onHand: 65, brand: "SoundMax", description: "Compact smart speaker with voice assistant support." },
  { seller: 4, category: "electronics", name: "TEST HDMI Cable 2m (4K)", slug: "test-hdmi-cable-2m", priceMinor: 590, onHand: 300, brand: "VoltEdge", description: "High-speed HDMI 2.0 cable, 4K@60Hz, 2 meters.", attributes: [["Length", "2m"], ["Resolution", "4K"]] },
  { seller: 4, category: "home", name: "TEST Ceramic Plate Set (12 pcs)", slug: "test-ceramic-plate-set", priceMinor: 2990, onHand: 50, brand: "FesCraft", description: "12-piece glazed ceramic dinnerware set." },
  { seller: 4, category: "home", name: "TEST Handwoven Moroccan Rug 160x230", slug: "test-moroccan-rug", priceMinor: 11990, onHand: 7, brand: "FesCraft", condition: "USED", description: "Vintage handwoven Berber rug, 160x230cm.", attributes: [["Size", "160x230cm"]] },
  { seller: 4, category: "fashion", name: "TEST Leather Babouche Slippers", slug: "test-babouche-slippers", priceMinor: 1990, onHand: 50, brand: "FesCraft", description: "Handmade Moroccan leather babouche slippers.", variants: [
    { name: "Brown", sku: "TEST-FC-BB-BRN", priceMinor: 1990, onHand: 25, attributes: { Color: "Brown" } },
    { name: "Black", sku: "TEST-FC-BB-BLK", priceMinor: 1990, onHand: 25, attributes: { Color: "Black" } },
  ] },
  { seller: 4, category: "fashion", name: "TEST Merino Wool Sweater", slug: "test-wool-sweater", priceMinor: 2990, onHand: 25, brand: "FesStyle", description: "Lightweight merino wool crew-neck sweater." },
  { seller: 4, category: "beauty", name: "TEST Ghassoul Clay Mask 500g", slug: "test-ghassoul-clay", priceMinor: 690, onHand: 150, brand: "FesBeauty", description: "Natural rhassoul (ghassoul) clay for face and hair." },
  { seller: 4, category: "beauty", name: "TEST Rose Water Toner 200ml", slug: "test-rose-water-toner", priceMinor: 990, onHand: 90, brand: "FesBeauty", description: "Steam-distilled rose water facial toner.", variants: [
    { name: "Rose", sku: "TEST-FB-RW-ROS", priceMinor: 990, onHand: 50, attributes: { Scent: "Rose" } },
    { name: "Orange Blossom", sku: "TEST-FB-RW-OB", priceMinor: 1090, onHand: 40, attributes: { Scent: "Orange Blossom" } },
  ] },
  { seller: 4, category: "sports", name: "TEST Traditional Oud Instrument", slug: "test-oud-instrument", priceMinor: 14990, onHand: 4, brand: "FesSound", description: "Handcrafted traditional oud with case and spare strings." },
  { seller: 4, category: "sports", name: "TEST Darbuka Drum", slug: "test-darbuka-drum", priceMinor: 4990, onHand: 11, brand: "FesSound", description: "Aluminium darbuka drum with synthetic head." },



];

async function main(): Promise<void> {
  await verifyDevBranch(prisma);

  if (PRODUCTS.length !== 50) {
    throw new Error(`Expected exactly 50 products, found ${PRODUCTS.length}`);
  }

  // Resolve passwords (reuse persisted ones for idempotency) and hash them
  // OUTSIDE the transaction so the DB transaction stays short.
  const existing = loadCredentials();
  const accounts: Record<string, string> = {};
  for (const email of [...SELLERS.map((s) => s.email), ...BUYERS]) {
    accounts[email] = existing[email] ?? strongPassword();
  }
  const hashes = new Map<string, string>();
  for (const [email, password] of Object.entries(accounts)) {
    hashes.set(email, await hashPassword(password));
  }

  await prisma.$transaction(async (tx) => {
    // 1. Categories
    const categoryIds = new Map<CategoryKey, string>();
    for (const c of CATEGORIES) {
      const cat = await tx.category.upsert({
        where: { slug: c.slug },
        update: { name: c.name, isActive: true },
        create: { name: c.name, slug: c.slug, isActive: true },
      });
      categoryIds.set(c.key, cat.id);
    }

    // 2. Sellers + merchants + merchant settings
    const merchantIds = new Map<number, string>();
    for (let i = 0; i < SELLERS.length; i++) {
      const s = SELLERS[i]!;
      const passwordHash = hashes.get(s.email)!;
      const user = await tx.user.upsert({
        where: { email: s.email },
        update: { name: s.name, role: "SELLER", status: "ACTIVE", passwordHash },
        create: {
          email: s.email,
          name: s.name,
          role: "SELLER",
          status: "ACTIVE",
          passwordHash,
          locale: "ar",
        },
      });
      const merchant = await tx.merchant.upsert({
        where: { slug: s.slug },
        update: { ownerId: user.id, name: s.name, status: "ACTIVE" },
        create: {
          ownerId: user.id,
          name: s.name,
          slug: s.slug,
          description: "TEST dataset merchant (synthetic, non-real).",
          status: "ACTIVE",
        },
      });
      merchantIds.set(i, merchant.id);
      await tx.merchantSettings.upsert({
        where: { merchantId: merchant.id },
        update: {},
        create: { merchantId: merchant.id, currency: "MAD", serviceArea: ["MA"], codEnabled: true },
      });
    }

    // 3. Buyers
    for (const email of BUYERS) {
      const passwordHash = hashes.get(email)!;
      await tx.user.upsert({
        where: { email },
        update: { role: "BUYER", status: "ACTIVE", passwordHash },
        create: {
          email,
          name: `${email.split("@")[0]!.toUpperCase()} (TEST)`,
          role: "BUYER",
          status: "ACTIVE",
          passwordHash,
          locale: "ar",
        },
      });
    }

    // 4. Products (+ variants, inventory, attributes)
    for (const p of PRODUCTS) {
      const merchantId = merchantIds.get(p.seller)!;
      const categoryId = categoryIds.get(p.category)!;
      const product = await tx.product.upsert({
        where: { slug: p.slug },
        update: {
          merchantId,
          categoryId,
          name: p.name,
          description: p.description ?? `${p.name} — test dataset product.`,
          brand: p.brand ?? null,
          sku: `TEST-SKU-${p.slug.toUpperCase()}`,
          priceMinor: p.priceMinor,
          salePriceMinor: p.salePriceMinor ?? null,
          condition: p.condition ?? "NEW",
          status: "PUBLISHED",
          moderationStatus: "APPROVED",
          weightGrams: p.weightGrams ?? null,
        },
        create: {
          merchantId,
          categoryId,
          name: p.name,
          slug: p.slug,
          description: p.description ?? `${p.name} — test dataset product.`,
          brand: p.brand,
          sku: `TEST-SKU-${p.slug.toUpperCase()}`,
          priceMinor: p.priceMinor,
          currency: "MAD",
          salePriceMinor: p.salePriceMinor,
          condition: p.condition ?? "NEW",
          status: "PUBLISHED",
          moderationStatus: "APPROVED",
          weightGrams: p.weightGrams,
          publishedAt: new Date(),
        },
      });

      if (p.attributes?.length) {
        await tx.productAttribute.deleteMany({ where: { productId: product.id } });
        for (const [name, value] of p.attributes) {
          await tx.productAttribute.create({ data: { productId: product.id, name, value } });
        }
      }

      if (p.variants?.length) {
        for (const v of p.variants) {
          const variant = await tx.productVariant.upsert({
            where: { productId_sku: { productId: product.id, sku: v.sku } },
            update: { name: v.name, priceMinor: v.priceMinor, attributes: v.attributes },
            create: {
              productId: product.id,
              name: v.name,
              sku: v.sku,
              priceMinor: v.priceMinor,
              currency: "MAD",
              attributes: v.attributes,
            },
          });
          const inv = await tx.inventoryItem.findFirst({
            where: { productId: product.id, variantId: variant.id },
          });
          if (inv) {
            await tx.inventoryItem.update({ where: { id: inv.id }, data: { onHand: v.onHand, reserved: 0 } });
          } else {
            await tx.inventoryItem.create({
              data: { productId: product.id, variantId: variant.id, sku: v.sku, onHand: v.onHand, reserved: 0, lowStockThreshold: 5 },
            });
          }
        }
      } else {
        const inv = await tx.inventoryItem.findFirst({
          where: { productId: product.id, variantId: null },
        });
        if (inv) {
          await tx.inventoryItem.update({ where: { id: inv.id }, data: { onHand: p.onHand, reserved: 0 } });
        } else {
          await tx.inventoryItem.create({
            data: { productId: product.id, variantId: null, onHand: p.onHand, reserved: 0, lowStockThreshold: 5 },
          });
        }
      }
    }
  }, { maxWait: 20000, timeout: 120000 });

  saveCredentials(accounts);

  // --- Verification summary (no credentials printed) ---
  const testEmail = { endsWith: "@example.test" } as const;
  const sellerCount = await prisma.user.count({ where: { email: testEmail, role: "SELLER" } });
  const buyerCount = await prisma.user.count({ where: { email: testEmail, role: "BUYER" } });
  const merchantCount = await prisma.merchant.count({ where: { slug: { startsWith: "test-" } } });
  const categoryCount = await prisma.category.count({ where: { slug: { startsWith: "test-" } } });
  const productCount = await prisma.product.count({ where: { slug: { startsWith: "test-" } } });
  const variantCount = await prisma.productVariant.count({ where: { sku: { startsWith: "TEST-" } } });
  const inventoryCount = await prisma.inventoryItem.count({
    where: { product: { slug: { startsWith: "test-" } } },
  });
  const purchasable = await prisma.product.count({
    where: {
      slug: { startsWith: "test-" },
      status: "PUBLISHED",
      moderationStatus: "APPROVED",
      merchant: { status: "ACTIVE" },
    },
  });

  const perSeller = await prisma.merchant.findMany({
    where: { slug: { startsWith: "test-" } },
    select: { slug: true, _count: { select: { products: true } } },
    orderBy: { slug: "asc" },
  });
  const perCategory = await prisma.category.findMany({
    where: { slug: { startsWith: "test-" } },
    select: { slug: true, _count: { select: { products: true } } },
    orderBy: { slug: "asc" },
  });

  console.log("\n[seed] SUMMARY");
  console.log(`  sellers=${sellerCount} buyers=${buyerCount} merchants=${merchantCount}`);
  console.log(`  categories=${categoryCount} products=${productCount} variants=${variantCount} inventory=${inventoryCount}`);
  console.log(`  purchasable=${purchasable} (PUBLISHED+APPROVED+ACTIVE merchant)`);
  console.log("  per-seller:", perSeller.map((m) => `${m.slug}:${m._count.products}`).join(" "));
  console.log("  per-category:", perCategory.map((c) => `${c.slug}:${c._count.products}`).join(" "));
  console.log(`  credentials saved to ${CREDENTIALS_FILE} (git-ignored, never printed)`);
}

main()
  .catch((err) => {
    console.error("[seed] failed:", err instanceof Error ? err.message : err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });


