/**
 * Runs once when the server starts.
 *
 * A Vercel preview deployment must prove it is isolated before it serves a
 * single page: its own database, its own session secret. Without them it
 * refuses to start rather than quietly writing to the production catalogue.
 */
export async function register(): Promise<void> {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  if (process.env.VERCEL_ENV !== "preview") return;
  const { assertPreviewIsolation } = await import("./lib/env");
  assertPreviewIsolation();
}
