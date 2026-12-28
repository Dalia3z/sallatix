"use client";

import Image from "next/image";
import { useState } from "react";
import { useLocale, useT } from "@/components/locale-provider";

/** Product image gallery: main image + thumbnail strip. */
export function ProductGallery({
  images,
  name,
}: {
  images: { objectKey: string; altText: string | null }[];
  name: string;
}) {
  const t = useT();
  const locale = useLocale();
  const [active, setActive] = useState(0);
  if (images.length === 0) return null;
  const current = images[active] ?? images[0]!;

  return (
    <div>
      <div className="relative aspect-square w-full overflow-hidden rounded-lg bg-brand-50">
        <Image
          src={current.objectKey}
          alt={locale === "ar" ? name : (current.altText ?? name)}
          fill
          sizes="(max-width: 768px) 100vw, 600px"
          priority
          className="object-cover"
        />
      </div>
      {images.length > 1 ? (
        <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
          {images.map((img, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setActive(i)}
              aria-label={t.product.viewImage(i + 1)}
              className={`relative h-16 w-16 shrink-0 overflow-hidden rounded-lg border-2 transition-colors ${
                i === active ? "border-brand-600" : "border-transparent hover:border-brand-200"
              }`}
            >
              <Image src={img.objectKey} alt="" fill sizes="64px" className="object-cover" />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
