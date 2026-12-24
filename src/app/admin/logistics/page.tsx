import { guardAdminPage } from "@/lib/auth/page-guard";
import { listCarriers, listShipments } from "@/lib/admin/queries";
import { CarrierStatusControl, NewCarrierForm } from "../_components/forms";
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

const shipmentColumns: TableColumn[] = [
  { key: "tracking", header: "Tracking" },
  { key: "state", header: "State" },
  { key: "carrier", header: "Carrier" },
  { key: "created", header: "Created" },
];

const carrierColumns: TableColumn[] = [
  { key: "code", header: "Code" },
  { key: "name", header: "Name" },
  { key: "status", header: "Status" },
  { key: "cod", header: "COD" },
  { key: "manage", header: "Manage" },
];

export default async function AdminLogisticsPage() {
  const guard = await guardAdminPage("admin.logistics.view");
  if (guard.status !== "ok") {
    return (
      <UnauthorizedState
        reason={guard.status}
        missing={guard.status === "forbidden" ? guard.missing : undefined}
      />
    );
  }

  const [shipments, carriers] = await Promise.all([listShipments(), listCarriers()]);

  return (
    <div>
      <PageHeader
        title="Logistics & Carriers"
        description="Shipment tracking and carrier integration status."
      />
      <div className="space-y-6">
        <Card title="Shipments">
          {!shipments.ok ? (
            <UnavailableState />
          ) : (
            <DataTable
              columns={shipmentColumns}
              rows={shipments.data.map((s) => ({
                tracking: s.trackingNumber ?? s.externalShipmentId ?? "—",
                state: <StatusBadge label={s.state} tone={autoTone(s.state)} />,
                carrier: s.carrierId ?? "—",
                created: formatDateTime(s.createdAt),
              }))}
            />
          )}
        </Card>
        <Card title="Carriers">
          {!carriers.ok ? (
            <UnavailableState />
          ) : (
            <div className="space-y-4">
              <NewCarrierForm />
              <DataTable
                columns={carrierColumns}
                rows={carriers.data.map((c) => ({
                  code: c.code,
                  name: c.name,
                  status: <StatusBadge label={c.status} tone={autoTone(c.status)} />,
                  cod: c.codSupported ? "Yes" : "No",
                  manage: (
                    <CarrierStatusControl carrierId={c.id} currentStatus={c.status} />
                  ),
                }))}
              />
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
