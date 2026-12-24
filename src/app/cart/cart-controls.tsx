"use client";

import { useActionState } from "react";
import {
  clearCartAction,
  removeCartItemAction,
  updateCartItemAction,
} from "@/lib/cart/cart-actions";
import { t } from "@/lib/i18n";

export function CartItemControls({
  itemId,
  quantity,
}: {
  itemId: string;
  quantity: number;
}) {
  const [updateState, updateAction, updatePending] = useActionState(
    updateCartItemAction,
    {},
  );
  const [removeState, removeAction, removePending] = useActionState(
    removeCartItemAction,
    {},
  );

  return (
    <div className="flex items-center gap-2">
      <form action={updateAction} className="flex items-center gap-2">
        <input type="hidden" name="itemId" value={itemId} />
        <input
          name="quantity"
          type="number"
          min={1}
          max={100}
          defaultValue={quantity}
          aria-label={t.cart.quantity}
          className="w-16 rounded-lg border border-brand-200 bg-surface px-2 py-1 text-sm text-brand-950 outline-none focus:border-brand-500"
        />
        <button
          type="submit"
          disabled={updatePending}
          className="rounded-lg border border-brand-200 px-2.5 py-1 text-sm text-brand-900 hover:bg-brand-50 disabled:opacity-60"
        >
          {t.cart.update}
        </button>
      </form>
      <form action={removeAction}>
        <input type="hidden" name="itemId" value={itemId} />
        <button
          type="submit"
          disabled={removePending}
          className="rounded-lg px-2.5 py-1 text-sm text-red-600 hover:bg-red-50 disabled:opacity-60"
        >
          {t.cart.remove}
        </button>
      </form>
      {updateState.error ?? removeState.error ? (
        <p className="text-xs text-red-600">
          {updateState.error ?? removeState.error}
        </p>
      ) : null}
    </div>
  );
}

export function ClearCartButton() {
  const [state, action, pending] = useActionState(clearCartAction, {});

  return (
    <form action={action}>
      <button
        type="submit"
        disabled={pending}
        className="rounded-lg border border-brand-200 px-3 py-1.5 text-sm text-brand-900 hover:bg-brand-50 disabled:opacity-60"
      >
        {t.cart.clear}
      </button>
      {state.error ? (
        <p className="mt-1 text-xs text-red-600">{state.error}</p>
      ) : null}
    </form>
  );
}
