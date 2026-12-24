import { guardAdminPage } from "@/lib/auth/page-guard";
import { listAuditLogs } from "@/lib/admin/queries";
import {
  Card,
  DataTable,
  formatDateTime,
  PageHeader,
  UnauthorizedState,
  UnavailableState,
  type TableColumn,
} from "../_components/ui";

const columns: TableColumn[] = [
  { key: "action", header: "Action" },
  { key: "entityType", header: "Entity" },
  { key: "entityId", header: "Entity ID" },
  { key: "actorId", header: "Actor" },
  { key: "created", header: "Created" },
];

export default async function AdminSecurityPage() {
  const guard = await guardAdminPage("admin.security.view");
  if (guard.status !== "ok") {
    return (
      <UnauthorizedState
        reason={guard.status}
        missing={guard.status === "forbidden" ? guard.missing : undefined}
      />
    );
  }

  const logs = await listAuditLogs();

  return (
    <div>
      <PageHeader
        title="Security & Audit"
        description="Append-only audit log of administrative actions. Sensitive metadata is excluded from the list view."
      />
      <Card>
        {!logs.ok ? (
          <UnavailableState />
        ) : (
          <DataTable
            columns={columns}
            rows={logs.data.map((l) => ({
              action: l.action,
              entityType: l.entityType ?? "—",
              entityId: l.entityId ? (
                <code className="text-xs">{l.entityId}</code>
              ) : (
                "—"
              ),
              actorId: l.actorId ? <code className="text-xs">{l.actorId}</code> : "—",
              created: formatDateTime(l.createdAt),
            }))}
          />
        )}
      </Card>
    </div>
  );
}
