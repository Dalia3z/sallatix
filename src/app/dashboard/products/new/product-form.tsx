"use client";

import { useActionState } from "react";
import { createProductAction } from "@/lib/catalog/product-actions";

const inputClass =
  "mt-1 block w-full rounded-lg border border-brand-200 bg-surface px-3 py-2 text-sm text-brand-950 outline-none transition-colors focus:border-brand-500";

interface Category {
  id: string;
  name: string;
}

export function ProductForm({ categories }: { categories: Category[] }) {
  const [state, formAction, pending] = useActionState(createProductAction, {});

  return (
    <form action={formAction} className="mt-6 space-y-4">
      <div>
        <label htmlFor="name" className="block text-sm font-medium text-brand-900">
          Name
        </label>
        <input id="name" name="name" type="text" required className={inputClass} />
        {state.errors?.name ? (
          <p className="mt-1 text-xs text-red-600">{state.errors.name}</p>
        ) : null}
      </div>

      <div>
        <label htmlFor="description" className="block text-sm font-medium text-brand-900">
          Description
        </label>
        <textarea id="description" name="description" rows={4} className={inputClass} />
        {state.errors?.description ? (
          <p className="mt-1 text-xs text-red-600">{state.errors.description}</p>
        ) : null}
      </div>

      <div>
        <label htmlFor="brand" className="block text-sm font-medium text-brand-900">
          Brand (optional)
        </label>
        <input id="brand" name="brand" type="text" className={inputClass} />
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
          {state.errors?.price ? (
            <p className="mt-1 text-xs text-red-600">{state.errors.price}</p>
          ) : null}
        </div>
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
      </div>

      <div>
        <label htmlFor="categoryId" className="block text-sm font-medium text-brand-900">
          Category (optional)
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
        className="w-full rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-brand-700 disabled:opacity-60"
      >
        {pending ? "Saving…" : "Save product"}
      </button>
    </form>
  );
}
