import { guardAdminPage } from "@/lib/auth/page-guard";
import {
  Card,
  PageHeader,
  UnauthorizedState,
  UnavailableState,
} from "../_components/ui";

const REPORT_TYPES = [
  "Sales and order summary",
  "COD settlement reconciliation",
  "Return and dispute summary",
  "Carrier performance summary",
  "Inventory and low-stock report",
  "Audit and security events",
];

export default async function AdminReportsPage() {
  const guard = await guardAdminPage("admin.reports.view");
  if (guard.status !== "ok") {
    return (
      <UnauthorizedState
        reason={guard.status}
        missing={guard.status === "forbidden" ? guard.missing : undefined}
      />
    );
  }

  return (
    <div>
      <PageHeader
        title="Reports & Exports"
        description="Authorized data exports. Exports require admin.reports.export, are rate-limited, and exclude data the operator is not permitted to see."
      />
      <div className="space-y-6">
        <Card title="Available reports">
          <ul className="list-inside list-disc space-y-1 text-sm text-brand-900/80">
            {REPORT_TYPES.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
        </Card>
        <Card title="Export status">
          <UnavailableState label="Export generation requires a connected database and the admin.reports.export permission. No exports can be generated until the data source is available." />
        </Card>
      </div>
    </div>
  );
}
