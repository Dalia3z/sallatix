import { guardAdminPage } from "@/lib/auth/page-guard";
import { listMerchants, listUsers } from "@/lib/admin/queries";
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

const userColumns: TableColumn[] = [
  { key: "email", header: "Email" },
  { key: "name", header: "Name" },
  { key: "role", header: "Role" },
  { key: "status", header: "Status" },
  { key: "created", header: "Created" },
];

const merchantColumns: TableColumn[] = [
  { key: "name", header: "Name" },
  { key: "slug", header: "Slug" },
  { key: "status", header: "Status" },
  { key: "created", header: "Created" },
];

export default async function AdminUsersPage() {
  const guard = await guardAdminPage("admin.users.view");
  if (guard.status !== "ok") {
    return (
      <UnauthorizedState
        reason={guard.status}
        missing={guard.status === "forbidden" ? guard.missing : undefined}
      />
    );
  }

  const [users, merchants] = await Promise.all([listUsers(), listMerchants()]);

  return (
    <div>
      <PageHeader
        title="Users & Merchants"
        description="Account and merchant administration. Role changes require admin.users.manage (SUPER_ADMIN only)."
      />
      <div className="space-y-6">
        <Card title="Users">
          {!users.ok ? (
            <UnavailableState />
          ) : (
            <DataTable
              columns={userColumns}
              rows={users.data.map((u) => ({
                email: u.email,
                name: u.name ?? "—",
                role: u.role,
                status: <StatusBadge label={u.status} tone={autoTone(u.status)} />,
                created: formatDateTime(u.createdAt),
              }))}
            />
          )}
        </Card>
        <Card title="Merchants">
          {!merchants.ok ? (
            <UnavailableState />
          ) : (
            <DataTable
              columns={merchantColumns}
              rows={merchants.data.map((m) => ({
                name: m.name,
                slug: m.slug,
                status: <StatusBadge label={m.status} tone={autoTone(m.status)} />,
                created: formatDateTime(m.createdAt),
              }))}
            />
          )}
        </Card>
      </div>
    </div>
  );
}
