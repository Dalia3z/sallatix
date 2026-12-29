import { notFound } from "next/navigation";

/**
 * The Arabic counterpart of the catch-all above. Its static `/ar` prefix makes
 * it more specific than the French catch-all, so an Arabic address that matches
 * no route lands here and not in the French tree.
 */
export default function UnmatchedArabicRoute(): never {
  notFound();
}
