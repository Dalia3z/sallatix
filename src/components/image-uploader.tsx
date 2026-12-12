"use client";

import { useRef, useState } from "react";

interface UploadedImage {
  key: string;
  url: string;
}

/**
 * Seller-facing image uploader (works on mobile + desktop). Selecting files
 * uploads them to Cloudflare R2 via the /api/uploads endpoint and renders the
 * resulting URLs as hidden form fields so the parent server action can persist
 * them alongside the product.
 */
export function ImageUploader({ max = 10 }: { max?: number }) {
  const [images, setImages] = useState<UploadedImage[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  async function handleFiles(files: FileList | null): Promise<void> {
    if (!files || files.length === 0) return;
    setBusy(true);
    setError(null);

    const next: UploadedImage[] = [];
    for (const file of Array.from(files)) {
      if (images.length + next.length >= max) {
        setError(`You can upload up to ${max} images.`);
        break;
      }
      try {
        const fd = new FormData();
        fd.append("file", file);
        const res = await fetch("/api/uploads", { method: "POST", body: fd });
        const data = (await res.json()) as { ok?: boolean; key?: string; url?: string; error?: string };
        if (!res.ok || !data.ok || !data.url || !data.key) {
          throw new Error(data.error ?? "Upload failed.");
        }
        next.push({ key: data.key, url: data.url });
      } catch (e) {
        setError(e instanceof Error ? e.message : "Upload failed.");
        break;
      }
    }

    setImages((prev) => [...prev, ...next]);
    setBusy(false);
    if (inputRef.current) inputRef.current.value = "";
  }

  function remove(index: number): void {
    setImages((prev) => prev.filter((_, i) => i !== index));
  }

  return (
    <div className="space-y-3">
      {/* Hidden inputs submit the uploaded URLs to the parent server action. */}
      {images.map((img) => (
        <input key={img.key} type="hidden" name="imageUrls" value={img.url} />
      ))}

      <input
        ref={inputRef}
        id="image-upload"
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={(e) => handleFiles(e.target.files)}
      />

      <div className="flex flex-wrap items-center gap-2">
        <label
          htmlFor="image-upload"
          className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-brand-300 bg-brand-50/50 px-4 py-2 text-sm font-medium text-brand-800 transition-colors hover:bg-brand-50"
        >
          <span aria-hidden>📷</span>
          {busy ? "Uploading…" : "Upload images"}
        </label>
        <span className="text-xs text-brand-900/60">
          Up to {max} images. The first one is the cover.
        </span>
      </div>

      {error ? (
        <p role="alert" className="text-xs text-red-600">
          {error}
        </p>
      ) : null}

      {images.length > 0 ? (
        <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4">
          {images.map((img, i) => (
            <li key={img.key} className="relative">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={img.url}
                alt={`Uploaded ${i + 1}`}
                className="aspect-square w-full rounded-lg border border-brand-100 object-cover"
              />
              <button
                type="button"
                onClick={() => remove(i)}
                className="absolute right-1 top-1 rounded-full bg-black/60 px-1.5 py-0.5 text-xs text-white hover:bg-black/80"
                aria-label={`Remove image ${i + 1}`}
              >
                ✕
              </button>
              {i === 0 ? (
                <span className="absolute bottom-1 left-1 rounded bg-brand-600 px-1.5 py-0.5 text-[10px] font-medium text-white">
                  Cover
                </span>
              ) : null}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
