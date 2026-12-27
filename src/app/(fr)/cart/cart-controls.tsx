"use client";

import { useActionState } from "react";
import {
  clearCartAction,
  removeCartItemAction,
  updateCartItemAction,
} from "@/lib/cart/cart-actions";
import { useT } from "@/components/locale-provider";

export function CartItemControls({
  itemId,
  quantity,
}: {
  itemId: string;
  quantity: number;
}) {
  const t = useT();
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
          className="h-10 w-16 rounded-sm border border-sand-300 bg-surface px-2 text-body tabular-nums text-ink outline-none transition-colors duration-150 focus:border-brand-600"
        />
        <button
          type="submit"
          disabled={updatePending}
          className="h-10 rounded-sm border border-sand-300 px-3 text-body text-ink transition-colors duration-150 hover:bg-sand-100 disabled:opacity-60"
        >
          {t.cart.update}
        </button>
      </form>
      <form action={removeAction}>
        <input type="hidden" name="itemId" value={itemId} />
        <button
          type="submit"
          disabled={removePending}
          className="h-10 rounded-sm px-3 text-body text-red-700 transition-colors duration-150 hover:bg-red-50 disabled:opacity-60"
        >
          {t.cart.remove}
        </button>
      </form>
      {updateState.error ?? removeState.error ? (
        <p className="text-meta text-red-700">
          {updateState.error ?? removeState.error}
        </p>
      ) : null}
    </div>
  );
}

export function ClearCartButton() {
  const t = useT();
  const [state, action, pending] = useActionState(clearCartAction, {});

  return (
    <form action={action}>
      <button
        type="submit"
        disabled={pending}
        className="h-10 rounded-sm border border-sand-300 px-3 text-body text-ink transition-colors duration-150 hover:bg-sand-100 disabled:opacity-60"
      >
        {t.cart.clear}
      </button>
      {state.error ? (
        <p className="mt-1 text-meta text-red-700">{state.error}</p>
      ) : null}
    </form>
  );
}
