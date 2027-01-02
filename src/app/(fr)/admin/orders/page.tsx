import { guardAdminPage } from "@/lib/auth/page-guard";
import { hasPermission, isAdminRole } from "@/lib/auth/permissions";
import { listRecentOrders } from "@/lib/admin/queries";
import { formatMinorUnits } from "@/lib/domain/money";
import { DeleteOrderForm } from "../_components/forms";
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

const baseColumns: TableColumn[] = [
  { key: "reference", header: "Reference" },
  { key: "status", header: "Status" },
  { key: "paymentState", header: "Payment" },
  { key: "method", header: "Method" },
  { key: "total", header: "Total" },
  // Where the buyer came from, recorded on the order at checkout. "no record"
  // is a checkout that carried no first-touch cookie at all - an older order, or
  // a browser that cleared it - and is deliberately not shown as direct.
  { key: "source", header: "Source" },
  { key: "campaign", header: "Campaign" },
  { key: "landing", header: "Landing" },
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

  // Deleting an order is reserved to the owner (admin.orders.delete), so the
  // column exists only for a SUPER_ADMIN. The action checks the same thing on
  // the server for every call; this only keeps the button off other screens.
  const canDelete =
    isAdminRole(guard.role) && hasPermission(guard.role, "admin.orders.delete");
  const columns: TableColumn[] = canDelete
    ? [...baseColumns, { key: "delete", header: "Delete" }]
    : baseColumns;

  const orders = await listRecentOrders();

  return (
    <div>
      <PageHeader
        title="Orders"
        description="Order and order-event inspection. Payment, fulfillment and settlement states are tracked separately. Source is where the buyer came from, recorded on the order at checkout."
      />
      {canDelete ? (
        <p className="mb-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
          Deleting an order removes it with its items, history, payment and
          supplier rows. It cannot be undone. Type the order reference to
          confirm.
        </p>
      ) : null}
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
              source: o.attributionSource
                ? o.attributionMedium
                  ? `${o.attributionSource} / ${o.attributionMedium}`
                  : o.attributionSource
                : "no record",
              campaign: o.attributionCampaign ?? "—",
              landing: o.attributionLandingPath ?? "—",
              created: formatDateTime(o.createdAt),
            }))}
          />
        )}
      </Card>
    </div>
  );
}
