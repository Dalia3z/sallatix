import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";

/**
 * Cloudflare R2 object storage (S3-compatible API).
 *
 * This module is SERVER-ONLY — it reads secret credentials from the
 * environment and must never be imported from a client component.
 */

export interface R2Config {
  accountId: string;
  accessKeyId: string;
  secretAccessKey: string;
  bucket: string;
  publicBaseUrl: string;
}

export function getR2Config(): R2Config {
  const accountId = process.env.R2_ACCOUNT_ID?.trim();
  const accessKeyId = process.env.R2_ACCESS_KEY_ID?.trim();
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY?.trim();
  const bucket = process.env.R2_BUCKET_NAME?.trim() || "sallatix";
  const publicBaseUrl = process.env.R2_PUBLIC_BASE_URL?.trim();

  if (!accountId || !accessKeyId || !secretAccessKey || !publicBaseUrl) {
    throw new Error(
      "R2 storage is not configured. Set R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, " +
        "R2_SECRET_ACCESS_KEY and R2_PUBLIC_BASE_URL.",
    );
  }

  return { accountId, accessKeyId, secretAccessKey, bucket, publicBaseUrl };
}

export function isR2Configured(): boolean {
  try {
    getR2Config();
    return true;
  } catch {
    return false;
  }
}

export interface R2UploadInput {
  /** Object key (path) inside the bucket, e.g. "products/<merchantId>/<uuid>.jpg". */
  key: string;
  body: Uint8Array;
  contentType: string;
}

export interface R2UploadResult {
  key: string;
  url: string;
}

export async function putObjectToR2(input: R2UploadInput): Promise<R2UploadResult> {
  const cfg = getR2Config();

  const client = new S3Client({
    region: "auto",
    endpoint: `https://${cfg.accountId}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId: cfg.accessKeyId,
      secretAccessKey: cfg.secretAccessKey,
    },
  });

  await client.send(
    new PutObjectCommand({
      Bucket: cfg.bucket,
      Key: input.key,
      Body: input.body,
      ContentType: input.contentType,
    }),
  );

  const base = cfg.publicBaseUrl.replace(/\/+$/, "");
  const key = input.key.replace(/^\/+/, "");
  return { key, url: `${base}/${key}` };
}
