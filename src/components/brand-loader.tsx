/** Branded "S" loader — draws the Sallatix "S" mark in a loop. */
export function BrandLoader({
  className = "h-10 w-10 text-brand-600",
}: {
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      role="status"
      aria-label="Chargement"
      className={className}
    >
      <path
        d="M8 8 C 8 5.5, 9.5 4, 12 4 C 14.5 4, 16 5.5, 16 8 C 16 10.5, 14.5 11.5, 12 12 C 9.5 12.5, 8 13.5, 8 16 C 8 18.5, 9.5 20, 12 20 C 14.5 20, 16 18.5, 16 16"
        pathLength={1}
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        className="animate-[s-draw_1.6s_ease-in-out_infinite]"
      />
    </svg>
  );
}
