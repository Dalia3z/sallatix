import { guardAdminPage } from "@/lib/auth/page-guard";
import { listPayments } from "@/lib/admin/queries";
import { formatMinorUnits } from "@/lib/domain/money";
import {
  autoTone,
  Card,
  DataTable,
  formatDateTime,
  PageHeader,
  StatusBadge,
  UnauthorizedState,
  UnavailableState,
  type TableColumn,
} from "../_components/ui";

const columns: TableColumn[] = [
  { key: "provider", header: "Provider" },
  { key: "method", header: "Method" },
  { key: "state", header: "State" },
  { key: "amount", header: "Amount" },
  { key: "created", header: "Created" },
];

export default async function AdminPaymentsPage() {
  const guard = await guardAdminPage("admin.payments.view");
  if (guard.status !== "ok") {
    return (
      <UnauthorizedState
        reason={guard.status}
        missing={guard.status === "forbidden" ? guard.missing : undefined}
      />
    );
  }

  const payments = await listPayments();

  return (
    <div>
      <PageHeader
        title="Payments"
        description="Payment-provider configuration and payment-event monitoring. No provider is configured for the MVP; unconfigured methods are not shown as operational."
      />
      <Card>
        {!payments.ok ? (
          <UnavailableState />
        ) : (
          <DataTable
            columns={columns}
            rows={payments.data.map((p) => ({
              provider: p.provider ?? "—",
              method: p.method,
              state: <StatusBadge label={p.state} tone={autoTone(p.state)} />,
              amount: formatMinorUnits(p.amountMinor, p.currency),
              created: formatDateTime(p.createdAt),
            }))}
          />
        )}
      </Card>
    </div>
  );
}
