const sections = [
  {
    title: "Domain core (implemented & tested)",
    items: [
      "Exact money handling (integer minor units, no floats)",
      "Inventory reserve / release / deduct / restock with ledger movements",
      "Order state machine with enforced transitions",
      "Carrier status normalization (Digylog left UNVERIFIED — no fabricated mapping)",
      "COD settlement reconciliation (delivery ≠ paid)",
    ],
  },
  {
    title: "Foundation (implemented)",
    items: [
      "Next.js App Router + TypeScript strict + Tailwind CSS v4",
      "Prisma schema targeting PostgreSQL (validated)",
      "Vitest unit-test harness",
      "Environment configuration with documented placeholders",
      "Docker Compose for local PostgreSQL",
    ],
  },
  {
    title: "Not yet implemented (honest status)",
    items: [
      "Authentication & authorization flows",
      "Live marketplace pages (catalog, product, checkout)",
      "Seller dashboard",
      "Carrier adapter + mock carrier runtime",
      "Database-backed integration tests (PostgreSQL instance required)",
    ],
  },
];

export default function Home() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <header className="mb-10">
        <p className="text-sm font-semibold text-brand-600">Engineering foundation</p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight text-brand-950">
          Sallatix
        </h1>
        <p className="mt-3 text-lg text-brand-900/80">
          Sell smarter. Manage better. Deliver with confidence.
        </p>
      </header>

      <p className="mb-8 rounded-xl border border-brand-200 bg-brand-50 p-4 text-sm text-brand-900">
        This is the working engineering shell for the Sallatix platform. It
        contains real, tested domain logic and a validated data model — not a
        visual mock of a marketplace. Feature status below is reported honestly.
      </p>

      <div className="space-y-6">
        {sections.map((section) => (
          <section
            key={section.title}
            className="rounded-xl border border-brand-100 bg-surface p-6 shadow-sm"
          >
            <h2 className="text-base font-semibold text-brand-950">
              {section.title}
            </h2>
            <ul className="mt-3 space-y-2">
              {section.items.map((item) => (
                <li key={item} className="flex gap-2 text-sm text-brand-900/90">
                  <span aria-hidden className="text-brand-500">
                    —
                  </span>
                  {item}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </main>
  );
}
