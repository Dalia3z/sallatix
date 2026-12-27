"use client";

import { useActionState } from "react";
import { updateProductAction } from "@/lib/catalog/product-actions";
import { ImageUploader } from "@/components/image-uploader";
import { Spinner } from "@/components/spinner";
import { getMinorUnitExponent } from "@/lib/domain/money";

const inputClass =
  "mt-1 block w-full rounded-lg border border-brand-200 bg-surface px-3 py-2 text-sm text-brand-950 outline-none transition-colors focus:border-brand-500";

function FieldError({ message }: { message?: string }) {
  return message ? <p className="mt-1 text-xs text-red-600">{message}</p> : null;
}

/** Integer minor units -> the decimal string a price input expects. */
function toDecimal(minor: number | null, currency: string): string {
  if (minor == null) return "";
  let exponent = 2;
  try {
    exponent = getMinorUnitExponent(currency);
  } catch {
    exponent = 2;
  }
  return (minor / 10 ** exponent).toFixed(exponent);
}

export interface EditProductValues {
  id: string;
  name: string;
  description: string | null;
  brand: string | null;
  sku: string | null;
  herodropSku: string | null;
  priceMinor: number;
  salePriceMinor: number | null;
  deliveryFeeMinor: number | null;
  currency: string;
  condition: string;
  status: string;
  moderationStatus: string;
  categoryId: string | null;
  weightGrams: number | null;
  lengthCm: number | null;
  widthCm: number | null;
  heightCm: number | null;
  images: Array<{ id: string; objectKey: string }>;
}

export function EditProductForm({
  product,
  categories,
}: {
  product: EditProductValues;
  categories: Array<{ id: string; name: string }>;
}) {
  const [state, formAction, pending] = useActionState(updateProductAction, {});

  return (
    <form action={formAction} className="mt-6 space-y-4">
      <input type="hidden" name="productId" value={product.id} />

      <div>
        <label htmlFor="name" className="block text-sm font-medium text-brand-900">
          Name
        </label>
        <input
          id="name"
          name="name"
          type="text"
          required
          defaultValue={product.name}
          className={inputClass}
        />
        <FieldError message={state.errors?.name} />
      </div>

      <div>
        <label htmlFor="description" className="block text-sm font-medium text-brand-900">
          Description
        </label>
        <textarea
          id="description"
          name="description"
          rows={4}
          defaultValue={product.description ?? ""}
          className={inputClass}
        />
        <FieldError message={state.errors?.description} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="brand" className="block text-sm font-medium text-brand-900">
            Brand (optional)
          </label>
          <input
            id="brand"
            name="brand"
            type="text"
            defaultValue={product.brand ?? ""}
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="sku" className="block text-sm font-medium text-brand-900">
            SKU (optional)
          </label>
          <input
            id="sku"
            name="sku"
            type="text"
            defaultValue={product.sku ?? ""}
            className={inputClass}
          />
        </div>
      </div>

      <div>
        <label htmlFor="herodropSku" className="block text-sm font-medium text-brand-900">
          HeroDrop SKU (optional)
        </label>
        <input
          id="herodropSku"
          name="herodropSku"
          type="text"
          defaultValue={product.herodropSku ?? ""}
          className={inputClass}
        />
        <p className="mt-1 text-xs text-brand-900/60">
          The supplier&apos;s product code. A confirmed order is only sent to HeroDrop when every
          product in it carries this code.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="price" className="block text-sm font-medium text-brand-900">
            Price
          </label>
          <input
            id="price"
            name="price"
            type="text"
            inputMode="decimal"
            required
            defaultValue={toDecimal(product.priceMinor, product.currency)}
            className={inputClass}
          />
          <FieldError message={state.errors?.price} />
        </div>
        <div>
          <label htmlFor="salePrice" className="block text-sm font-medium text-brand-900">
            Sale price (optional)
          </label>
          <input
            id="salePrice"
            name="salePrice"
            type="text"
            inputMode="decimal"
            defaultValue={toDecimal(product.salePriceMinor, product.currency)}
            className={inputClass}
          />
          <FieldError message={state.errors?.salePrice} />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="currency" className="block text-sm font-medium text-brand-900">
            Currency
          </label>
          <select
            id="currency"
            name="currency"
            className={inputClass}
            defaultValue={product.currency}
          >
            <option value="MAD">MAD (Moroccan dirham)</option>
            <option value="USD">USD</option>
            <option value="EUR">EUR</option>
          </select>
          <p className="mt-1 text-xs text-brand-900/60">
            Changing the currency does not convert the prices above.
          </p>
          <FieldError message={state.errors?.currency} />
        </div>
        <div>
          <label htmlFor="condition" className="block text-sm font-medium text-brand-900">
            Condition
          </label>
          <select
            id="condition"
            name="condition"
            className={inputClass}
            defaultValue={product.condition}
          >
            <option value="NEW">New</option>
            <option value="USED">Used</option>
            <option value="REFURBISHED">Refurbished</option>
          </select>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="deliveryFee" className="block text-sm font-medium text-brand-900">
            Delivery fee (optional)
          </label>
          <input
            id="deliveryFee"
            name="deliveryFee"
            type="text"
            inputMode="decimal"
            defaultValue={toDecimal(product.deliveryFeeMinor, product.currency)}
            className={inputClass}
          />
          <FieldError message={state.errors?.deliveryFee} />
        </div>
        <div>
          <label htmlFor="weightGrams" className="block text-sm font-medium text-brand-900">
            Weight in grams (optional)
          </label>
          <input
            id="weightGrams"
            name="weightGrams"
            type="number"
            min={0}
            defaultValue={product.weightGrams ?? ""}
            className={inputClass}
          />
          <FieldError message={state.errors?.weightGrams} />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label htmlFor="lengthCm" className="block text-sm font-medium text-brand-900">
            Length (cm)
          </label>
          <input
            id="lengthCm"
            name="lengthCm"
            type="number"
            min={0}
            defaultValue={product.lengthCm ?? ""}
            className={inputClass}
          />
          <FieldError message={state.errors?.lengthCm} />
        </div>
        <div>
          <label htmlFor="widthCm" className="block text-sm font-medium text-brand-900">
            Width (cm)
          </label>
          <input
            id="widthCm"
            name="widthCm"
            type="number"
            min={0}
            defaultValue={product.widthCm ?? ""}
            className={inputClass}
          />
          <FieldError message={state.errors?.widthCm} />
        </div>
        <div>
          <label htmlFor="heightCm" className="block text-sm font-medium text-brand-900">
            Height (cm)
          </label>
          <input
            id="heightCm"
            name="heightCm"
            type="number"
            min={0}
            defaultValue={product.heightCm ?? ""}
            className={inputClass}
          />
          <FieldError message={state.errors?.heightCm} />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="categoryId" className="block text-sm font-medium text-brand-900">
            Category
          </label>
          <select
            id="categoryId"
            name="categoryId"
            className={inputClass}
            defaultValue={product.categoryId ?? ""}
          >
            <option value="">None</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="status" className="block text-sm font-medium text-brand-900">
            Visibility
          </label>
          <select id="status" name="status" className={inputClass} defaultValue={product.status}>
            <option value="PUBLISHED">Published</option>
            <option value="DRAFT">Draft (hidden)</option>
            <option value="ARCHIVED">Archived (hidden, kept with its order history)</option>
          </select>
          <p className="mt-1 text-xs text-brand-900/60">
            Moderation: {product.moderationStatus}. A published product is only
            visible to buyers once it is approved.
          </p>
        </div>
      </div>

      <div className="rounded-lg border border-brand-100 p-4">
        <span className="block text-sm font-medium text-brand-900">Images</span>
        {product.images.length > 0 ? (
          <ul className="mt-2 grid grid-cols-3 gap-3 sm:grid-cols-4">
            {product.images.map((img, i) => (
              <li key={img.id} className="relative">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={img.objectKey}
                  alt={`${product.name} image ${i + 1}`}
                  className="aspect-square w-full rounded-lg border border-brand-100 object-cover"
                />
                {i === 0 ? (
                  <span className="absolute bottom-1 left-1 rounded bg-brand-600 px-1.5 py-0.5 text-[10px] font-medium text-white">
                    Cover
                  </span>
                ) : null}
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-xs text-brand-900/60">This product has no images yet.</p>
        )}
        <p className="mt-3 text-xs text-brand-900/60">
          Uploaded images are added to the gallery above. Existing images are kept.
        </p>
        <div className="mt-2">
          <ImageUploader max={10} />
        </div>
        <FieldError message={state.errors?.images} />
      </div>

      {state.error ? (
        <p role="alert" className="text-sm text-red-600">
          {state.error}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={pending}
        className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-brand-700 disabled:opacity-60"
      >
        {pending ? (
          <>
            <Spinner />
            Saving…
          </>
        ) : (
          "Save changes"
        )}
      </button>
    </form>
  );
}
