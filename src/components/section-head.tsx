import { Link } from "@/components/locale-link";
import { IconArrowRight } from "@/components/icons";

/**
 * The head of a homepage block: a title, an optional count, and the way into
 * the full list, on one line, over a hairline rule.
 *
 * Every shelf on the page uses it, which is what makes the page read as one
 * system instead of a stack of unrelated sections: the same size, the same
 * rule, the same arrow that nudges 2px when the pointer arrives.
 */
export function SectionHead({
  title,
  meta,
  href,
  linkLabel,
}: {
  title: string;
  meta?: string;
  href: string;
  linkLabel: string;
}) {
  return (
    <header className="mb-4 flex items-end justify-between gap-4 border-b border-sand-200 pb-3 md:mb-6">
      <div className="min-w-0">
        <h2 className="font-display text-title font-semibold tracking-tight text-ink">
          {title}
        </h2>
        {meta ? <p className="mt-1 text-meta text-sand-600">{meta}</p> : null}
      </div>
      <Link
        href={href}
        className="group inline-flex min-h-8 shrink-0 items-center gap-1 py-1.5 text-body font-medium text-brand-700 transition-colors duration-150 hover:text-brand-800"
      >
        {linkLabel}
        <IconArrowRight className="h-4 w-4 transition-transform duration-200 ease-out-quad group-hover:translate-x-0.5" />
      </Link>
    </header>
  );
}
