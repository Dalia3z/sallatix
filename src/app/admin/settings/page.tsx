import { guardAdminPage } from "@/lib/auth/page-guard";
import { listSystemSettings } from "@/lib/admin/queries";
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
  { key: "key", header: "Key" },
  { key: "value", header: "Value" },
  { key: "description", header: "Description" },
  { key: "updated", header: "Updated" },
];

export default async function AdminSettingsPage() {
  const guard = await guardAdminPage("admin.settings.view");
  if (guard.status !== "ok") {
    return (
      <UnauthorizedState
        reason={guard.status}
        missing={guard.status === "forbidden" ? guard.missing : undefined}
      />
    );
  }

  const settings = await listSystemSettings();

  return (
    <div>
      <PageHeader
        title="Settings & Localization"
        description="Platform settings, feature flags, and localization. Changes require admin.settings.manage."
      />
      <Card>
        {!settings.ok ? (
          <UnavailableState />
        ) : (
          <DataTable
            columns={columns}
            rows={settings.data.map((s) => ({
              key: <code className="text-xs">{s.key}</code>,
              value: s.value == null ? "—" : JSON.stringify(s.value),
              description: s.description ?? "—",
              updated: formatDateTime(s.updatedAt),
            }))}
          />
        )}
      </Card>
    </div>
  );
}
