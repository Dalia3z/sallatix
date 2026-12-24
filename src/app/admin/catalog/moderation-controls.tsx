"use client";

import { useActionState } from "react";
import {
  approveProductAction,
  rejectProductAction,
  suspendProductAction,
} from "@/lib/catalog/moderation-actions";

function ApproveButton({ productId }: { productId: string }) {
  const [state, formAction, pending] = useActionState(approveProductAction, {});
  return (
    <form action={formAction}>
      <input type="hidden" name="productId" value={productId} />
      <button
        type="submit"
        disabled={pending}
        className="rounded-lg bg-green-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-green-700 disabled:opacity-60"
      >
        {pending ? "…" : "Approve"}
      </button>
      {state.error ? <p className="mt-1 text-xs text-red-600">{state.error}</p> : null}
    </form>
  );
}

function RejectForm({ productId }: { productId: string }) {
  const [state, formAction, pending] = useActionState(rejectProductAction, {});
  return (
    <form action={formAction} className="flex flex-wrap items-center gap-2">
      <input type="hidden" name="productId" value={productId} />
      <input
        name="reason"
        placeholder="Reason"
        required
        className="w-40 rounded-lg border border-brand-200 px-2 py-1.5 text-xs text-brand-950 outline-none focus:border-brand-500"
      />
      <button
        type="submit"
        disabled={pending}
        className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-red-700 disabled:opacity-60"
      >
        {pending ? "…" : "Reject"}
      </button>
      {state.error ? <p className="text-xs text-red-600">{state.error}</p> : null}
    </form>
  );
}

function SuspendButton({ productId }: { productId: string }) {
  const [state, formAction, pending] = useActionState(suspendProductAction, {});
  return (
    <form action={formAction}>
      <input type="hidden" name="productId" value={productId} />
      <button
        type="submit"
        disabled={pending}
        className="rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-amber-700 disabled:opacity-60"
      >
        {pending ? "…" : "Suspend"}
      </button>
      {state.error ? <p className="mt-1 text-xs text-red-600">{state.error}</p> : null}
    </form>
  );
}

export function ModerationControls({
  productId,
  status,
  moderationStatus,
}: {
  productId: string;
  status: string;
  moderationStatus: string;
}) {
  if (moderationStatus === "PENDING" || moderationStatus === "FLAGGED") {
    return (
      <div className="flex flex-col gap-2">
        <ApproveButton productId={productId} />
        <RejectForm productId={productId} />
      </div>
    );
  }
  if (status === "PUBLISHED" && moderationStatus === "APPROVED") {
    return <SuspendButton productId={productId} />;
  }
  return <span className="text-xs text-brand-900/50">—</span>;
}
