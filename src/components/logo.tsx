import Image from "next/image";

/**
 * The wordmark.
 *
 * `sizes` is not cosmetic: without it the browser assumes the logo spans the
 * whole viewport and asks the image optimizer for a 1920px-wide copy of a
 * 32px-tall logo — 39 KB on every page. Every placement here is 80–100px wide,
 * so 120px covers them all (and a 2x screen picks the 256px variant).
 */
export function Logo({
  className = "h-8 w-auto",
  priority = false,
  sizes = "120px",
}: {
  className?: string;
  priority?: boolean;
  sizes?: string;
}) {
  return (
    <Image
      src="/sallatix-logo.png"
      alt="Sallatix"
      width={790}
      height={316}
      sizes={sizes}
      className={className}
      priority={priority}
    />
  );
}
