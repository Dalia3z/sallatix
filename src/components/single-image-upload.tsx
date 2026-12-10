"use client";

import { useRef, useState } from "react";

/** Single-image uploader (CIN, logo, cover). Emits a hidden form field. */
export function SingleImageUpload({
  name,
  purpose = "kyc",
  label = "Upload image",
  accept = "image/*",
  defaultImage = null,
}: {
  name: string;
  purpose?: string;
  label?: string;
  accept?: string;
  defaultImage?: string | null;
}) {
  const [url, setUrl] = useState<string | null>(defaultImage);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  async function onChange(e: React.ChangeEvent<HTMLInputElement>): Promise<void> {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("purpose", purpose);
      const res = await fetch("/api/uploads", { method: "POST", body: fd });
      const data = (await res.json()) as {
        ok?: boolean;
        url?: string;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.url) {
        throw new Error(data.error ?? "Upload failed.");
      }
      setUrl(data.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div>
      {url ? <input type="hidden" name={name} value={url} /> : null}
      <div className="flex items-center gap-3">
        {url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={url}
            alt=""
            className="h-20 w-20 rounded-lg border border-brand-100 object-cover"
          />
        ) : null}
        <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-dashed border-brand-300 bg-brand-50/50 px-4 py-2 text-sm font-medium text-brand-800 hover:bg-brand-50">
          {busy ? "Uploading…" : label}
          <input
            ref={inputRef}
            type="file"
            accept={accept}
            className="hidden"
            onChange={onChange}
          />
        </label>
        {url ? (
          <button
            type="button"
            onClick={() => setUrl(null)}
            className="text-xs text-red-600 hover:underline"
          >
            Remove
          </button>
        ) : null}
      </div>
      {error ? <p className="mt-1 text-xs text-red-600">{error}</p> : null}
    </div>
  );
}
