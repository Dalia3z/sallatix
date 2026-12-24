"use client";

import { useActionState } from "react";
import { archiveProductAction } from "@/lib/catalog/product-actions";

/**
 * Archive a product (the seller's delete). Reversible from the edit form:
 * set Visibility back to Published or Draft.
 */
export function ArchiveProductButton({ productId }: { productId: string }) {
  const [state, formAction, pending] = useActionState(archiveProductAction, {});

  return (
    <form action={formAction}>
      <input type="hidden" name="productId" value={productId} />
      <button
        type="submit"
        disabled={pending}
        title="Hides the product from the storefront. You can restore it from Edit product."
        className="text-xs font-medium text-red-600 hover:underline disabled:opacity-60"
      >
        {pending ? "Archiving…" : "Archive"}
      </button>
      {state.error ? <p className="mt-1 text-xs text-red-600">{state.error}</p> : null}
    </form>
  );
}
