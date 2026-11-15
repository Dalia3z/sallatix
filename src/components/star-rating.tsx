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
      aria-label={`${value} out of 5 stars`}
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
