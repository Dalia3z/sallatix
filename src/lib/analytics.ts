/**
 * Google Analytics 4.
 *
 * One measurement ID for the whole store: the French tree and the Arabic tree
 * are the same site with two front doors, and Google counts them as one
 * property so a report does not have to be added up by hand.
 *
 * It is a constant rather than an environment variable on purpose. The tag is
 * public by nature - it is in the page source of every site that runs it - and
 * a missing variable in one deployment would silently stop the data with
 * nothing on the page to show for it.
 */
export const GA_MEASUREMENT_ID = "G-4X0G8LE9VJ";
