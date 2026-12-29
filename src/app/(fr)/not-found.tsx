import { NotFoundView } from "@/components/not-found-view";

/**
 * The French 404.
 *
 * Reached two ways: a page that calls notFound() (a product slug that never
 * existed), and the catch-all below, which is what an address that matches no
 * route lands on. Both render inside the French shell, so the header, the
 * footer, the search field and the language switcher are the ones the buyer
 * already had.
 */
export default function FrenchNotFound() {
  return <NotFoundView locale="fr" />;
}
