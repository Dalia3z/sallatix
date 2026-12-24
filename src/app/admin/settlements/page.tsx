import { guardAdminPage } from "@/lib/auth/page-guard";
import { listSettlements } from "@/lib/admin/queries";
import { formatMinorUnits, getMinorUnitExponent } from "@/lib/domain/money";
import { SettlementControls } from "../_components/forms";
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

function minorToInput(amountMinor: number | null, currency: string): string {
  if (amountMinor == null) return "";
  let exp = 2;
  try {
    exp = getMinorUnitExponent(currency);
  } catch {
    // fall back to 2 decimals for unknown currencies
  }
  return (amountMinor / 10 ** exp).toFixed(exp);
}

const columns: TableColumn[] = [
  { key: "state", header: "State" },
  { key: "expected", header: "Expected" },
  { key: "collected", header: "Collected" },
  { key: "remitted", header: "Remitted" },
  { key: "discrepancy", header: "Discrepancy" },
  { key: "reconcile", header: "Reconcile" },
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
        description="Cash-on-delivery reconciliation. Record the amount the carrier collected and the amount remitted to the merchant to reconcile each order."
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
              reconcile: (
                <SettlementControls
                  settlementId={s.id}
                  collectedDefault={minorToInput(s.collectedAmountMinor, s.currency)}
                  remittedDefault={minorToInput(s.remittedAmountMinor, s.currency)}
                />
              ),
            }))}
          />
        )}
      </Card>
    </div>
  );
}
