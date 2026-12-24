import { t } from "@/lib/i18n";

export function StarRating({
  value,
  className = "text-sm",
}: {
  value: number;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center gap-0.5 ${className}`}
      aria-label={t.product.ratingAria(value)}
    >
      {[1, 2, 3, 4, 5].map((n) => (
        <span
          key={n}
          className={n <= Math.round(value) ? "text-yellow-400" : "text-brand-200"}
          aria-hidden
        >
          ★
        </span>
      ))}
    </span>
  );
}
