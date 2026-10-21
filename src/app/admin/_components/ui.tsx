import type { ReactNode } from "react";

export type Tone = "success" | "warning" | "danger" | "info" | "neutral";

const toneClasses: Record<Tone, string> = {
  success: "border-green-200 bg-green-100 text-green-800",
  warning: "border-amber-200 bg-amber-100 text-amber-800",
  danger: "border-red-200 bg-red-100 text-red-800",
  info: "border-blue-200 bg-blue-100 text-blue-800",
  neutral: "border-gray-200 bg-gray-100 text-gray-700",
};

export function StatusBadge({ label, tone = "neutral" }: { label: string; tone?: Tone }) {
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-full border px-2 py-0.5 text-xs font-medium ${toneClasses[tone]}`}
    >
      {label}
    </span>
  );
}

/** Heuristic display tone for enum-ish status values. */
export function autoTone(value: string | null | undefined): Tone {
  const v = (value ?? "").toUpperCase();
  if (
    [
      "ACTIVE",
      "PUBLISHED",
      "APPROVED",
      "PAID",
      "DELIVERED",
      "SUCCEEDED",
      "HEALTHY",
      "RESOLVED",
      "RESOLVED_BUYER",
      "RESOLVED_SELLER",
      "CLOSED",
      "RECONCILED",
      "RESTOCKED",
      "SENT",
    ].includes(v)
  ) {
    return "success";
  }
  if (
    [
      "SUSPENDED",
      "REJECTED",
      "FAILED",
      "DOWN",
      "DISCREPANCY",
      "URGENT",
      "CANCELLED",
      "EXCEPTION",
      "DEACTIVATED",
    ].includes(v)
  ) {
    return "danger";
  }
  if (
    [
      "PENDING",
      "DRAFT",
      "IN_TRANSIT",
      "RUNNING",
      "RETRYING",
      "HIGH",
      "OPEN",
      "UNDER_INVESTIGATION",
      "PENDING_REVIEW",
      "FLAGGED",
      "DEGRADED",
      "PROCESSING",
      "AUTHORIZED",
    ].includes(v)
  ) {
    return "warning";
  }
  return "neutral";
}

export function PageHeader({ title, description }: { title: string; description?: string }) {
  return (
    <header className="mb-6">
      <h1 className="text-2xl font-bold tracking-tight text-brand-950">{title}</h1>
      {description ? <p className="mt-1 text-sm text-brand-900/70">{description}</p> : null}
    </header>
  );
}

export function Card({
  title,
  description,
  children,
}: {
  title?: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <section className="rounded-xl border border-brand-100 bg-surface p-5 shadow-sm">
      {title ? <h2 className="text-base font-semibold text-brand-950">{title}</h2> : null}
      {description ? <p className="mt-1 text-sm text-brand-900/70">{description}</p> : null}
      <div className="mt-3">{children}</div>
    </section>
  );
}

export function StatCard({
  label,
  value,
  hint,
}: {
  label: string;
  value: ReactNode;
  hint?: string;
}) {
  return (
    <div className="rounded-xl border border-brand-100 bg-surface p-4 shadow-sm">
      <p className="text-sm text-brand-900/70">{label}</p>
      <p className="mt-1 text-2xl font-semibold text-brand-950">{value}</p>
      {hint ? <p className="mt-1 text-xs text-brand-900/60">{hint}</p> : null}
    </div>
  );
}

export function UnavailableState({ label }: { label?: string }) {
  return (
    <div className="rounded-xl border border-dashed border-brand-200 bg-surface p-6 text-center">
      <p className="font-medium text-brand-900">Data source not connected</p>
      <p className="mx-auto mt-1 max-w-md text-sm text-brand-900/70">
        {label ??
          "This section requires a connected database or external source. Metrics are not shown unless they can be computed from real data."}
      </p>
    </div>
  );
}

export function UnauthorizedState({
  reason,
  missing,
}: {
  reason: "unauthenticated" | "forbidden";
  missing?: string[];
}) {
  return (
    <main className="mx-auto max-w-lg px-4 py-24 text-center">
      <h1 className="text-xl font-bold text-brand-950">
        {reason === "unauthenticated" ? "Authentication required" : "Access denied"}
      </h1>
      <p className="mt-2 text-sm text-brand-900/70">
        {reason === "unauthenticated"
          ? "Sign in with an authorized administrator account to access this area."
          : "Your account does not have the required permissions to view this page."}
      </p>
      {missing && missing.length > 0 ? (
        <p className="mt-2 text-xs text-brand-900/60">
          Required permissions: {missing.join(", ")}
        </p>
      ) : null}
    </main>
  );
}

export function EmptyState({ message }: { message: string }) {
  return (
    <div className="rounded-xl border border-brand-100 bg-surface p-6 text-center text-sm text-brand-900/70">
      {message}
    </div>
  );
}

export interface TableColumn {
  key: string;
  header: string;
}

export function DataTable({
  columns,
  rows,
}: {
  columns: TableColumn[];
  rows: Record<string, ReactNode>[];
}) {
  if (rows.length === 0) return <EmptyState message="No records found." />;
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr>
            {columns.map((c) => (
              <th
                key={c.key}
                className="px-3 py-2 text-start font-medium text-brand-900/60"
              >
                {c.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i} className="border-t border-brand-50">
              {columns.map((c) => (
                <td key={c.key} className="px-3 py-2 align-top text-brand-950">
                  {row[c.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function formatDateTime(value: Date | string | null | undefined): string {
  if (!value) return "—";
  const d = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString();
}
