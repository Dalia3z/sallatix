import { guardAdminPage } from "@/lib/auth/page-guard";
import { listSettlements } from "@/lib/admin/queries";
import { formatMinorUnits } from "@/lib/domain/money";
import {
  autoTone,
  Card,
  DataTable,
  PageHeader,
  StatusBadge,
  UnauthorizedState,
  UnavailableState,
  type TableColumn,
} from "../_components/ui";

const columns: TableColumn[] = [
  { key: "state", header: "State" },
  { key: "expected", header: "Expected" },
  { key: "collected", header: "Collected" },
  { key: "remitted", header: "Remitted" },
  { key: "discrepancy", header: "Discrepancy" },
];

export default async function AdminSettlementsPage() {
  const guard = await guardAdminPage("admin.settlements.view");
  if (guard.status !== "ok") {
    return (
      <UnauthorizedState
        reason={guard.status}
        missing={guard.status === "forbidden" ? guard.missing : undefined}
      />
    );
  }

  const settlements = await listSettlements();

  return (
    <div>
      <PageHeader
        title="COD Settlements"
        description="Cash-on-delivery reconciliation. Delivery is tracked separately from collection and remittance."
      />
      <Card>
        {!settlements.ok ? (
          <UnavailableState />
        ) : (
          <DataTable
            columns={columns}
            rows={settlements.data.map((s) => ({
              state: <StatusBadge label={s.state} tone={autoTone(s.state)} />,
              expected: formatMinorUnits(s.expectedAmountMinor, s.currency),
              collected:
                s.collectedAmountMinor == null
                  ? "—"
                  : formatMinorUnits(s.collectedAmountMinor, s.currency),
              remitted:
                s.remittedAmountMinor == null
                  ? "—"
                  : formatMinorUnits(s.remittedAmountMinor, s.currency),
              discrepancy:
                s.discrepancyMinor == null
                  ? "—"
                  : formatMinorUnits(s.discrepancyMinor, s.currency),
            }))}
          />
        )}
      </Card>
    </div>
  );
}
