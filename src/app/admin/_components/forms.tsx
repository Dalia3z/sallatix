"use client";

import { useActionState } from "react";
import {
  createCarrierAction,
  deleteOrderAction,
  createCategoryAction,
  deleteCategoryAction,
  deleteUserAction,
  moderateReviewAction,
  updateCarrierStatusAction,
  updateCategoryAction,
  updateMerchantStatusAction,
  updateSettlementAction,
  updateUserRoleAction,
  updateUserStatusAction,
} from "@/lib/admin/admin-actions";

interface FormState {
  ok?: boolean;
  error?: string;
}

function ErrorMsg({ state }: { state: FormState }) {
  return state.error ? (
    <span className="text-xs text-red-600">{state.error}</span>
  ) : null;
}

const selectClass =
  "rounded-lg border border-brand-200 bg-surface px-2 py-1 text-xs text-brand-950";
const buttonClass =
  "rounded-lg border border-brand-200 px-2 py-1 text-xs text-brand-900 hover:bg-brand-50 disabled:opacity-60";

const ROLES = ["BUYER", "SELLER", "SELLER_STAFF", "CARRIER_OPERATOR", "SUPPORT_AGENT", "ADMIN", "SUPER_ADMIN"];
const USER_STATUSES = ["ACTIVE", "SUSPENDED", "DEACTIVATED"];
const MERCHANT_STATUSES = ["PENDING_REVIEW", "ACTIVE", "SUSPENDED", "REJECTED"];
const CARRIER_STATUSES = ["DRAFT", "ACTIVE", "SUSPENDED", "RETIRED"];

export function UserRoleControl({ userId, currentRole }: { userId: string; currentRole: string }) {
  const [state, action, pending] = useActionState(updateUserRoleAction, {});
  return (
    <form action={action} className="flex items-center gap-1">
      <input type="hidden" name="userId" value={userId} />
      <select name="role" defaultValue={currentRole} className={selectClass}>
        {ROLES.map((r) => (
          <option key={r} value={r}>{r}</option>
        ))}
      </select>
      <button type="submit" disabled={pending} className={buttonClass}>Save</button>
      <ErrorMsg state={state} />
    </form>
  );
}

export function UserStatusControl({ userId, currentStatus }: { userId: string; currentStatus: string }) {
  const [state, action, pending] = useActionState(updateUserStatusAction, {});
  return (
    <form action={action} className="flex items-center gap-1">
      <input type="hidden" name="userId" value={userId} />
      <select name="status" defaultValue={currentStatus} className={selectClass}>
        {USER_STATUSES.map((s) => (
          <option key={s} value={s}>{s}</option>
        ))}
      </select>
      <button type="submit" disabled={pending} className={buttonClass}>Save</button>
      <ErrorMsg state={state} />
    </form>
  );
}

export function DeleteUserButton({ userId }: { userId: string }) {
  const [state, action, pending] = useActionState(deleteUserAction, {});
  return (
    <form action={action} className="inline-flex items-center gap-1">
      <input type="hidden" name="userId" value={userId} />
      <button
        type="submit"
        disabled={pending}
        className="rounded-lg px-2 py-1 text-xs text-red-600 hover:bg-red-50 disabled:opacity-60"
      >
        Delete
      </button>
      <ErrorMsg state={state} />
    </form>
  );
}

export function MerchantStatusControl({ merchantId, currentStatus }: { merchantId: string; currentStatus: string }) {
  const [state, action, pending] = useActionState(updateMerchantStatusAction, {});
  return (
    <form action={action} className="flex items-center gap-1">
      <input type="hidden" name="merchantId" value={merchantId} />
      <select name="status" defaultValue={currentStatus} className={selectClass}>
        {MERCHANT_STATUSES.map((s) => (
          <option key={s} value={s}>{s}</option>
        ))}
      </select>
      <button type="submit" disabled={pending} className={buttonClass}>Save</button>
      <ErrorMsg state={state} />
    </form>
  );
}

export function NewCategoryForm() {
  const [state, action, pending] = useActionState(createCategoryAction, {});
  return (
    <form action={action} className="flex flex-wrap items-center gap-2">
      <input
        name="name"
        type="text"
        placeholder="New category name"
        required
        className="rounded-lg border border-brand-200 bg-surface px-3 py-2 text-sm text-brand-950 outline-none focus:border-brand-500"
      />
      <button
        type="submit"
        disabled={pending}
        className="rounded-lg bg-brand-600 px-3 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-60"
      >
        Add category
      </button>
      {state.ok ? <span className="text-xs font-medium text-green-600">Added ✓</span> : null}
      <ErrorMsg state={state} />
    </form>
  );
}

export function CategoryRowControls({
  category,
}: {
  category: { id: string; name: string; isActive: boolean };
}) {
  const [editState, editAction, editPending] = useActionState(updateCategoryAction, {});
  const [delState, delAction, delPending] = useActionState(deleteCategoryAction, {});
  return (
    <div className="flex flex-wrap items-center gap-2">
      <form action={editAction} className="flex items-center gap-1">
        <input type="hidden" name="categoryId" value={category.id} />
        <input
          name="name"
          type="text"
          defaultValue={category.name}
          required
          className="rounded-lg border border-brand-200 bg-surface px-2 py-1 text-xs text-brand-950"
        />
        <select name="isActive" defaultValue={category.isActive ? "true" : "false"} className={selectClass}>
          <option value="true">Active</option>
          <option value="false">Inactive</option>
        </select>
        <button type="submit" disabled={editPending} className={buttonClass}>Save</button>
      </form>
      <form action={delAction} className="inline-flex items-center gap-1">
        <input type="hidden" name="categoryId" value={category.id} />
        <button
          type="submit"
          disabled={delPending}
          className="rounded-lg px-2 py-1 text-xs text-red-600 hover:bg-red-50 disabled:opacity-60"
        >
          Delete
        </button>
      </form>
      <ErrorMsg state={editState} />
      <ErrorMsg state={delState} />
    </div>
  );
}

export function ReviewModerationControls({ reviewId, status }: { reviewId: string; status: string }) {
  const [state, action, pending] = useActionState(moderateReviewAction, {});
  return (
    <form action={action} className="flex items-center gap-1">
      <input type="hidden" name="reviewId" value={reviewId} />
      <select name="status" defaultValue={status} className={selectClass}>
        {["PENDING", "PUBLISHED", "REJECTED", "HIDDEN", "DELETE"].map((s) => (
          <option key={s} value={s}>{s}</option>
        ))}
      </select>
      <button type="submit" disabled={pending} className={buttonClass}>Apply</button>
      <ErrorMsg state={state} />
    </form>
  );
}

const inputClass =
  "rounded-lg border border-brand-200 bg-surface px-2 py-1 text-xs text-brand-950 outline-none focus:border-brand-500";

export function NewCarrierForm() {
  const [state, action, pending] = useActionState(createCarrierAction, {});
  return (
    <form action={action} className="flex flex-wrap items-end gap-2">
      <label className="flex flex-col gap-1 text-xs text-brand-900/70">
        Code
        <input
          name="code"
          type="text"
          placeholder="e.g. AMANA"
          required
          className={inputClass}
        />
      </label>
      <label className="flex flex-col gap-1 text-xs text-brand-900/70">
        Name
        <input
          name="name"
          type="text"
          placeholder="Carrier name"
          required
          className={inputClass}
        />
      </label>
      <label className="flex items-center gap-1 text-xs text-brand-900">
        <input name="codSupported" type="checkbox" value="true" defaultChecked />
        COD
      </label>
      <button
        type="submit"
        disabled={pending}
        className="rounded-lg bg-brand-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-brand-700 disabled:opacity-60"
      >
        Add carrier
      </button>
      {state.ok ? <span className="text-xs font-medium text-green-600">Added ✓</span> : null}
      <ErrorMsg state={state} />
    </form>
  );
}

export function CarrierStatusControl({
  carrierId,
  currentStatus,
}: {
  carrierId: string;
  currentStatus: string;
}) {
  const [state, action, pending] = useActionState(updateCarrierStatusAction, {});
  return (
    <form action={action} className="flex items-center gap-1">
      <input type="hidden" name="carrierId" value={carrierId} />
      <select name="status" defaultValue={currentStatus} className={selectClass}>
        {CARRIER_STATUSES.map((s) => (
          <option key={s} value={s}>{s}</option>
        ))}
      </select>
      <button type="submit" disabled={pending} className={buttonClass}>Save</button>
      <ErrorMsg state={state} />
    </form>
  );
}

export function SettlementControls({
  settlementId,
  collectedDefault,
  remittedDefault,
}: {
  settlementId: string;
  collectedDefault: string;
  remittedDefault: string;
}) {
  const [state, action, pending] = useActionState(updateSettlementAction, {});
  return (
    <form action={action} className="flex flex-wrap items-end gap-2">
      <input type="hidden" name="settlementId" value={settlementId} />
      <label className="flex flex-col gap-1 text-xs text-brand-900/70">
        Collected
        <input
          name="collected"
          type="text"
          inputMode="decimal"
          defaultValue={collectedDefault}
          placeholder="0.00"
          className={inputClass}
        />
      </label>
      <label className="flex flex-col gap-1 text-xs text-brand-900/70">
        Remitted
        <input
          name="remitted"
          type="text"
          inputMode="decimal"
          defaultValue={remittedDefault}
          placeholder="0.00"
          className={inputClass}
        />
      </label>
      <button type="submit" disabled={pending} className={buttonClass}>Reconcile</button>
      <ErrorMsg state={state} />
    </form>
  );
}

/**
 * Delete one order. The reference has to be typed back before the button does
 * anything: the server action checks it against the order it is asked to
 * remove, so a click alone can never delete a sale.
 */
export function DeleteOrderForm({
  orderId,
  reference,
}: {
  orderId: string;
  reference: string;
}) {
  const [state, action, pending] = useActionState(deleteOrderAction, {});
  return (
    <form action={action} className="flex items-center gap-1">
      <input type="hidden" name="orderId" value={orderId} />
      <input
        name="reference"
        placeholder={reference}
        aria-label={`Type ${reference} to confirm deletion`}
        autoComplete="off"
        className={`${selectClass} w-36`}
      />
      <button
        type="submit"
        disabled={pending}
        className={buttonClass}
        aria-label={`Delete order ${reference}`}
      >
        Delete
      </button>
      {state.ok ? (
        <span className="text-xs text-brand-700">Deleted</span>
      ) : (
        <ErrorMsg state={state} />
      )}
    </form>
  );
}
