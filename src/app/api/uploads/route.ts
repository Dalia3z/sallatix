import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { getAuthContext } from "@/lib/auth/authorize";
import { getSellerMerchant } from "@/lib/auth/seller";
import { isR2Configured, putObjectToR2 } from "@/lib/storage/r2";

/**
 * Image upload endpoint for authenticated users.
 *
 * Accepts a single multipart file under the "file" field plus an optional
 * "purpose" ("product" | "kyc" | "avatar"), validates it server-side
 * (type + size), uploads it to Cloudflare R2 and returns the public URL plus
 * the object key. Product uploads additionally require an active merchant.
 */

const ALLOWED_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/avif",
]);

const EXT_BY_TYPE: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/avif": "avif",
};

const PURPOSES = new Set(["product", "kyc", "avatar"]);

function maxBytes(): number {
  const raw = Number(process.env.UPLOAD_MAX_BYTES ?? 10 * 1024 * 1024);
  return Number.isFinite(raw) && raw > 0 ? raw : 10 * 1024 * 1024;
}

export async function POST(request: Request): Promise<NextResponse> {
  const ctx = await getAuthContext();
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  if (!isR2Configured()) {
    return NextResponse.json({ error: "Storage is not configured." }, { status: 503 });
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: "Invalid upload." }, { status: 400 });
  }

  const purpose = String(formData.get("purpose") ?? "product").trim();
  if (!PURPOSES.has(purpose)) {
    return NextResponse.json({ error: "Invalid purpose." }, { status: 400 });
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "No file provided." }, { status: 400 });
  }
  if (!ALLOWED_TYPES.has(file.type)) {
    return NextResponse.json({ error: "Unsupported image type." }, { status: 400 });
  }
  if (file.size === 0) {
    return NextResponse.json({ error: "Empty file." }, { status: 400 });
  }
  if (file.size > maxBytes()) {
    return NextResponse.json({ error: "File is too large." }, { status: 413 });
  }

  const ext = EXT_BY_TYPE[file.type] ?? "bin";
  let key: string;
  if (purpose === "product") {
    const merchant = await getSellerMerchant(ctx.userId);
    if (!merchant) {
      return NextResponse.json(
        { error: "Seller account required." },
        { status: 403 },
      );
    }
    key = `products/${merchant.id}/${randomUUID()}.${ext}`;
  } else {
    key = `${purpose}/${ctx.userId}/${randomUUID()}.${ext}`;
  }
  const body = new Uint8Array(await file.arrayBuffer());

  try {
    const result = await putObjectToR2({ key, body, contentType: file.type });
    return NextResponse.json({ ok: true, key: result.key, url: result.url });
  } catch (err) {
    console.error("[upload] failed:", err instanceof Error ? err.message : err);
    return NextResponse.json({ error: "Upload failed. Please try again." }, { status: 500 });
  }
}
