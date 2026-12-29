import { notFound } from "next/navigation";

/**
 * Everything the French store does not have.
 *
 * Without this file an unknown address is answered by Next's built-in 404: a
 * white page with no header, no footer and no way back into the shop. This
 * route catches the address, raises notFound(), and the French not-found page
 * draws the real one. Routes that do exist are matched before a catch-all, so
 * nothing on the site is affected.
 */
export default function UnmatchedFrenchRoute(): never {
  notFound();
}
