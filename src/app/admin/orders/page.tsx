import { guardAdminPage } from "@/lib/auth/page-guard";
import { listRecentOrders } from "@/lib/admin/queries";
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
  { key: "reference", header: "Reference" },
  { key: "status", header: "Status" },
  { key: "paymentState", header: "Payment" },
  { key: "method", header: "Method" },
  { key: "total", header: "Total" },
  { key: "created", header: "Created" },
];

export default async function AdminOrdersPage() {
  const guard = await guardAdminPage("admin.orders.view");
  if (guard.status !== "ok") {
    return (
      <UnauthorizedState
        reason={guard.status}
        missing={guard.status === "forbidden" ? guard.missing : undefined}
      />
    );
  }

  const orders = await listRecentOrders();

  return (
    <div>
      <PageHeader
        title="Orders"
        description="Order and order-event inspection. Payment, fulfillment and settlement states are tracked separately."
      />
      <Card>
        {!orders.ok ? (
          <UnavailableState />
        ) : (
          <DataTable
            columns={columns}
            rows={orders.data.map((o) => ({
              reference: o.reference,
              status: <StatusBadge label={o.status} tone={autoTone(o.status)} />,
              paymentState: (
                <StatusBadge label={o.paymentState} tone={autoTone(o.paymentState)} />
              ),
              method: o.paymentMethod,
              total: formatMinorUnits(o.totalMinor, o.currency),
              created: formatDateTime(o.createdAt),
            }))}
          />
        )}
      </Card>
    </div>
  );
}
