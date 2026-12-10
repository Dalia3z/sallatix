import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";

/**
 * Uploads the 15 hero banner images (5 slides x desktop/tablet/mobile) to
 * Cloudflare R2 under predictable keys:
 *   hero/{slide-slug}-{size}.{ext}
 * Uses a single shared S3 client (connection reuse) for speed.
 */

const DIR = process.env.HERO_IMAGES_DIR;

const SLIDES: { match: RegExp; slug: string }[] = [
  { match: /Moroccan_Marketplace/i, slug: "moroccan-marketplace" },
  { match: /Sell_With_Us/i, slug: "sell-with-us" },
  { match: /Deliver/i, slug: "deliver" },
  { match: /New_Drops/i, slug: "new-drops" },
  { match: /Deals/i, slug: "deals" },
];

/** Optional comma-separated slug filter, e.g. "deliver,deals". */
const ONLY = (process.argv[2] ?? "")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

function sizeOf(name: string): string {
  if (/Desktop/i.test(name)) return "desktop";
  if (/Tablet/i.test(name)) return "tablet";
  return "mobile";
}

function contentTypeFor(ext: string): string {
  switch (ext) {
    case "jpg":
    case "jpeg":
      return "image/jpeg";
    case "webp":
      return "image/webp";
    case "avif":
      return "image/avif";
    default:
      return "image/png";
  }
}

async function main(): Promise<void> {
  if (!DIR) {
    throw new Error("HERO_IMAGES_DIR is not set.");
  }
  const client = new S3Client({
    region: "auto",
    endpoint: `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId: process.env.R2_ACCESS_KEY_ID ?? "",
      secretAccessKey: process.env.R2_SECRET_ACCESS_KEY ?? "",
    },
    maxAttempts: 2,
  });

  const files = (await readdir(DIR))
    .filter((f) => /\.(png|jpe?g|webp|avif)$/i.test(f))
    .sort();

  const base = (process.env.R2_PUBLIC_BASE_URL ?? "").replace(/\/+$/, "");
  const results: { slug: string; size: string; url: string }[] = [];

  for (const file of files) {
    const slide = SLIDES.find((s) => s.match.test(file));
    if (!slide) {
      console.warn("SKIP (no match):", file);
      continue;
    }
    if (ONLY.length > 0 && !ONLY.includes(slide.slug)) {
      continue;
    }
    const size = sizeOf(file);
    const ext = file.split(".").pop()!.toLowerCase();
    const key = `hero/${slide.slug}-${size}.${ext}`;
    const body = new Uint8Array(await readFile(join(DIR, file)));
    const t = Date.now();
    await client.send(
      new PutObjectCommand({
        Bucket: process.env.R2_BUCKET_NAME,
        Key: key,
        Body: body,
        ContentType: contentTypeFor(ext),
      }),
    );
    const url = `${base}/${key}`;
    results.push({ slug: slide.slug, size, url });
    console.log(`UPLOADED ${key} (${Date.now() - t}ms)`);
  }

  console.log("\n=== RESULTS (slug | size | url) ===");
  for (const r of results) {
    console.log(`${r.slug} | ${r.size} | ${r.url}`);
  }
}

main()
  .then(() => console.log("DONE"))
  .catch((err) => {
    const e = err as { name?: string; code?: string; message?: string; $metadata?: unknown };
    console.error("FAILED:", JSON.stringify({ name: e.name, code: e.code, message: e.message, meta: e.$metadata }));
    process.exit(1);
  });
