import { guardAdminPage } from "@/lib/auth/page-guard";
import { listBackgroundJobs, listIntegrationHealth } from "@/lib/admin/queries";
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

const healthColumns: TableColumn[] = [
  { key: "integration", header: "Integration" },
  { key: "status", header: "Status" },
  { key: "lastChecked", header: "Last checked" },
  { key: "message", header: "Message" },
];

const jobColumns: TableColumn[] = [
  { key: "type", header: "Type" },
  { key: "status", header: "Status" },
  { key: "attempts", header: "Attempts" },
  { key: "created", header: "Created" },
];

export default async function AdminIntegrationsPage() {
  const guard = await guardAdminPage("admin.integrations.view");
  if (guard.status !== "ok") {
    return (
      <UnauthorizedState
        reason={guard.status}
        missing={guard.status === "forbidden" ? guard.missing : undefined}
      />
    );
  }

  const [health, jobs] = await Promise.all([
    listIntegrationHealth(),
    listBackgroundJobs(),
  ]);

  return (
    <div>
      <PageHeader
        title="Integrations & Jobs"
        description="Integration health and background-job monitoring. Job management requires admin.jobs.manage."
      />
      <div className="space-y-6">
        <Card title="Integration health">
          {!health.ok ? (
            <UnavailableState />
          ) : (
            <DataTable
              columns={healthColumns}
              rows={health.data.map((h) => ({
                integration: h.integration,
                status: <StatusBadge label={h.status} tone={autoTone(h.status)} />,
                lastChecked: formatDateTime(h.lastCheckedAt),
                message: h.message ?? "—",
              }))}
            />
          )}
        </Card>
        <Card title="Background jobs">
          {!jobs.ok ? (
            <UnavailableState />
          ) : (
            <DataTable
              columns={jobColumns}
              rows={jobs.data.map((j) => ({
                type: j.type,
                status: <StatusBadge label={j.status} tone={autoTone(j.status)} />,
                attempts: `${j.attempts}/${j.maxAttempts}`,
                created: formatDateTime(j.createdAt),
              }))}
            />
          )}
        </Card>
      </div>
    </div>
  );
}
