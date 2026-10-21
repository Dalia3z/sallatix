"use client";

import { useActionState } from "react";
import { setStockAction } from "@/lib/catalog/inventory-actions";

export function StockForm({ productId, current }: { productId: string; current: number }) {
  const [state, formAction, pending] = useActionState(setStockAction, {});

  return (
    <form action={formAction} className="flex items-center gap-2">
      <input type="hidden" name="productId" value={productId} />
      <input
        name="quantity"
        type="number"
        min={0}
        defaultValue={current}
        aria-label="On-hand stock"
        className="w-20 rounded-lg border border-brand-200 px-2 py-1 text-xs text-brand-950 outline-none focus:border-brand-500"
      />
      <button
        type="submit"
        disabled={pending}
        className="rounded-lg bg-brand-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-brand-700 disabled:opacity-60"
      >
        {pending ? "…" : "Set"}
      </button>
      {state.error ? <p className="text-xs text-red-600">{state.error}</p> : null}
    </form>
  );
}
