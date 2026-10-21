import { guardAdminPage } from "@/lib/auth/page-guard";
import { listDisputes, listReturns } from "@/lib/admin/queries";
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

const returnColumns: TableColumn[] = [
  { key: "state", header: "State" },
  { key: "reason", header: "Reason" },
  { key: "restocked", header: "Restocked" },
  { key: "created", header: "Created" },
];

const disputeColumns: TableColumn[] = [
  { key: "reason", header: "Reason" },
  { key: "state", header: "State" },
  { key: "created", header: "Created" },
];

export default async function AdminReturnsPage() {
  const guard = await guardAdminPage("admin.returns.view");
  if (guard.status !== "ok") {
    return (
      <UnauthorizedState
        reason={guard.status}
        missing={guard.status === "forbidden" ? guard.missing : undefined}
      />
    );
  }

  const [returns, disputes] = await Promise.all([listReturns(), listDisputes()]);

  return (
    <div>
      <PageHeader
        title="Returns & Disputes"
        description="Return handling and buyer-dispute administration. Resolutions require resolve permissions."
      />
      <div className="space-y-6">
        <Card title="Returns">
          {!returns.ok ? (
            <UnavailableState />
          ) : (
            <DataTable
              columns={returnColumns}
              rows={returns.data.map((r) => ({
                state: <StatusBadge label={r.state} tone={autoTone(r.state)} />,
                reason: r.reason ?? "—",
                restocked: r.restocked ? "Yes" : "No",
                created: formatDateTime(r.createdAt),
              }))}
            />
          )}
        </Card>
        <Card title="Disputes">
          {!disputes.ok ? (
            <UnavailableState />
          ) : (
            <DataTable
              columns={disputeColumns}
              rows={disputes.data.map((d) => ({
                reason: d.reason,
                state: <StatusBadge label={d.state} tone={autoTone(d.state)} />,
                created: formatDateTime(d.createdAt),
              }))}
            />
          )}
        </Card>
      </div>
    </div>
  );
}
