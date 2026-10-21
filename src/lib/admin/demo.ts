/**
 * Helpers for distinguishing real operational data from demonstration data.
 * Demo rows are clearly namespaced by the seed (demo.sallatix.local emails and
 * "DEMO" name prefixes) and must never be presented as real commercial data.
 */
export function isDemoEmail(email: string | null | undefined): boolean {
  return !!email && email.toLowerCase().includes("demo.sallatix.local");
}

export function isDemoName(name: string | null | undefined): boolean {
  return !!name && name.toUpperCase().startsWith("DEMO");
}

export function isDemoRecord(fields: {
  email?: string | null;
  name?: string | null;
}): boolean {
  return isDemoEmail(fields.email) || isDemoName(fields.name);
}
