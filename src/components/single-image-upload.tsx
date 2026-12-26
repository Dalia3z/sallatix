"use client";

import { useRef, useState } from "react";

/** Single-image uploader (CIN, logo, cover). Emits a hidden form field. */
export function SingleImageUpload({
  name,
  purpose = "kyc",
  label = "Envoyer une image",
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
        throw new Error(data.error ?? "L'envoi a échoué.");
      }
      setUrl(data.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "L'envoi a échoué.");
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
            className="h-20 w-20 rounded-sm border border-sand-200 object-cover"
          />
        ) : null}
        <label className="inline-flex h-11 cursor-pointer items-center gap-2 rounded-sm border border-dashed border-sand-300 bg-sand-50 px-4 text-body font-medium text-ink hover:border-brand-600 hover:text-brand-700">
          {busy ? "Envoi…" : label}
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
            Retirer
          </button>
        ) : null}
      </div>
      {error ? <p className="mt-1 text-xs text-red-600">{error}</p> : null}
    </div>
  );
}
