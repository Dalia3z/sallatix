export function StatCard({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint?: string;
}) {
  return (
    <div className="rounded-2xl border border-brand-100 bg-surface p-5 shadow-sm">
      <p className="text-xs font-medium uppercase tracking-wide text-brand-900/50">
        {label}
      </p>
      <p className="mt-1 text-2xl font-bold tracking-tight text-brand-950">
        {value}
      </p>
      {hint ? <p className="mt-1 text-xs text-brand-900/60">{hint}</p> : null}
    </div>
  );
}
