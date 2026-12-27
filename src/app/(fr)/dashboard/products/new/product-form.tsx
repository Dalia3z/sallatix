"use client";

import { useActionState, useState } from "react";
import { createProductAction } from "@/lib/catalog/product-actions";
import { ImageUploader } from "@/components/image-uploader";
import { Spinner } from "@/components/spinner";

const inputClass =
  "mt-1 block w-full rounded-lg border border-brand-200 bg-surface px-3 py-2 text-sm text-brand-950 outline-none transition-colors focus:border-brand-500";

interface Category {
  id: string;
  name: string;
}

function FieldError({ message }: { message?: string }) {
  return message ? <p className="mt-1 text-xs text-red-600">{message}</p> : null;
}

interface VariantRow {
  color: string;
  size: string;
  thickness: string;
  length: string;
  price: string;
}

export function ProductForm({ categories }: { categories: Category[] }) {
  const [state, formAction, pending] = useActionState(createProductAction, {});
  const [variants, setVariants] = useState<VariantRow[]>([]);

  function addVariant(): void {
    setVariants((v) => [
      ...v,
      { color: "", size: "", thickness: "", length: "", price: "" },
    ]);
  }
  function updateVariant(i: number, field: keyof VariantRow, value: string): void {
    setVariants((v) =>
      v.map((row, idx) => (idx === i ? { ...row, [field]: value } : row)),
    );
  }
  function removeVariant(i: number): void {
    setVariants((v) => v.filter((_, idx) => idx !== i));
  }

  return (
    <form action={formAction} className="mt-6 space-y-4">
      <div>
        <label htmlFor="name" className="block text-sm font-medium text-brand-900">
          Name
        </label>
        <input id="name" name="name" type="text" required className={inputClass} />
        <FieldError message={state.errors?.name} />
      </div>

      <div>
        <label htmlFor="description" className="block text-sm font-medium text-brand-900">
          Description
        </label>
        <textarea id="description" name="description" rows={4} className={inputClass} />
        <FieldError message={state.errors?.description} />
      </div>

      <div>
        <span className="block text-sm font-medium text-brand-900">
          Product images (first is required)
        </span>
        <div className="mt-2">
          <ImageUploader max={10} />
        </div>
        <FieldError message={state.errors?.images} />
      </div>

      <div>
        <label htmlFor="imageUrl" className="block text-sm font-medium text-brand-900">
          Or paste an image URL (optional)
        </label>
        <input id="imageUrl" name="imageUrl" type="text" placeholder="https://…" className={inputClass} />
        <p className="mt-1 text-xs text-brand-900/60">
          Used only when no images are uploaded above.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="brand" className="block text-sm font-medium text-brand-900">
            Brand (optional)
          </label>
          <input id="brand" name="brand" type="text" className={inputClass} />
        </div>
        <div>
          <label htmlFor="sku" className="block text-sm font-medium text-brand-900">
            SKU (optional)
          </label>
          <input id="sku" name="sku" type="text" className={inputClass} />
        </div>
      </div>

      <div>
        <label htmlFor="herodropSku" className="block text-sm font-medium text-brand-900">
          HeroDrop SKU (optional)
        </label>
        <input id="herodropSku" name="herodropSku" type="text" className={inputClass} />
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
            placeholder="1499.99"
            className={inputClass}
          />
          <FieldError message={state.errors?.price} />
        </div>
        <div>
          <label htmlFor="salePrice" className="block text-sm font-medium text-brand-900">
            Sale price (optional)
          </label>
          <input id="salePrice" name="salePrice" type="text" inputMode="decimal" placeholder="1199.99" className={inputClass} />
          <FieldError message={state.errors?.salePrice} />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="currency" className="block text-sm font-medium text-brand-900">
            Currency
          </label>
          <select id="currency" name="currency" className={inputClass} defaultValue="MAD">
            <option value="MAD">MAD (Moroccan dirham)</option>
            <option value="USD">USD</option>
            <option value="EUR">EUR</option>
          </select>
        </div>
        <div>
          <label htmlFor="condition" className="block text-sm font-medium text-brand-900">
            Condition
          </label>
          <select id="condition" name="condition" className={inputClass} defaultValue="NEW">
            <option value="NEW">New</option>
            <option value="USED">Used</option>
            <option value="REFURBISHED">Refurbished</option>
          </select>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="stock" className="block text-sm font-medium text-brand-900">
            Stock (units on hand)
          </label>
          <input id="stock" name="stock" type="number" min={0} placeholder="10" className={inputClass} />
          <FieldError message={state.errors?.stock} />
        </div>
        <div>
          <label htmlFor="weightGrams" className="block text-sm font-medium text-brand-900">
            Weight in grams (optional)
          </label>
          <input id="weightGrams" name="weightGrams" type="number" min={0} placeholder="500" className={inputClass} />
          <FieldError message={state.errors?.weightGrams} />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="deliveryFee" className="block text-sm font-medium text-brand-900">
            Delivery fee in MAD (optional)
          </label>
          <input
            id="deliveryFee"
            name="deliveryFee"
            type="text"
            inputMode="decimal"
            placeholder="30"
            className={inputClass}
          />
          <FieldError message={state.errors?.deliveryFee} />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label htmlFor="lengthCm" className="block text-sm font-medium text-brand-900">
            Length (cm)
          </label>
          <input id="lengthCm" name="lengthCm" type="number" min={0} placeholder="20" className={inputClass} />
          <FieldError message={state.errors?.lengthCm} />
        </div>
        <div>
          <label htmlFor="widthCm" className="block text-sm font-medium text-brand-900">
            Width (cm)
          </label>
          <input id="widthCm" name="widthCm" type="number" min={0} placeholder="10" className={inputClass} />
          <FieldError message={state.errors?.widthCm} />
        </div>
        <div>
          <label htmlFor="heightCm" className="block text-sm font-medium text-brand-900">
            Height (cm)
          </label>
          <input id="heightCm" name="heightCm" type="number" min={0} placeholder="5" className={inputClass} />
          <FieldError message={state.errors?.heightCm} />
        </div>
      </div>

      <div>
        <label htmlFor="categoryId" className="block text-sm font-medium text-brand-900">
          Category
        </label>
        <select id="categoryId" name="categoryId" className={inputClass} defaultValue="">
          <option value="">None</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      <div className="rounded-lg border border-brand-100 p-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <span className="text-sm font-medium text-brand-900">
              Variants (optional)
            </span>
            <p className="text-xs text-brand-900/60">
              Color, size, thickness, length and a price override per option.
            </p>
          </div>
          <button
            type="button"
            onClick={addVariant}
            className="shrink-0 rounded-lg border border-brand-200 px-3 py-1.5 text-xs font-medium text-brand-900 hover:bg-brand-50"
          >
            + Add variant
          </button>
        </div>

        {variants.map((v, i) => (
          <div key={i} className="mt-3 rounded-lg border border-brand-100 bg-surface p-3">
            <div className="grid gap-2 sm:grid-cols-2">
              <input
                name="variantColor"
                value={v.color}
                onChange={(e) => updateVariant(i, "color", e.target.value)}
                placeholder="Color (e.g. Red)"
                className={inputClass}
              />
              <input
                name="variantSize"
                value={v.size}
                onChange={(e) => updateVariant(i, "size", e.target.value)}
                placeholder="Size (e.g. M)"
                className={inputClass}
              />
              <input
                name="variantThickness"
                value={v.thickness}
                onChange={(e) => updateVariant(i, "thickness", e.target.value)}
                placeholder="Thickness (e.g. 5mm)"
                className={inputClass}
              />
              <input
                name="variantLength"
                value={v.length}
                onChange={(e) => updateVariant(i, "length", e.target.value)}
                placeholder="Length (e.g. 30cm)"
                className={inputClass}
              />
              <input
                name="variantPrice"
                value={v.price}
                onChange={(e) => updateVariant(i, "price", e.target.value)}
                placeholder="Price override (optional)"
                inputMode="decimal"
                className={inputClass}
              />
            </div>
            <button
              type="button"
              onClick={() => removeVariant(i)}
              className="mt-2 text-xs text-red-600 hover:underline"
            >
              Remove variant
            </button>
          </div>
        ))}
      </div>

      <label className="flex items-start gap-2 text-sm text-brand-900/80">
        <input type="checkbox" name="publish" value="true" className="mt-0.5" />
        <span>
          Publish immediately (the product still requires moderation approval
          before it is publicly visible).
        </span>
      </label>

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
          "Save product"
        )}
      </button>
    </form>
  );
}
