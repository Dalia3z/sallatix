import { guardAdminPage } from "@/lib/auth/page-guard";
import { hasPermission, type AdminRole } from "@/lib/auth/permissions";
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
import {
  DeleteUserButton,
  MerchantStatusControl,
  UserRoleControl,
  UserStatusControl,
} from "../_components/forms";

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
  { key: "kyc", header: "KYC" },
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

  const canManage = hasPermission(guard.role as AdminRole, "admin.users.manage");
  const [users, merchants] = await Promise.all([listUsers(), listMerchants()]);

  const userCols = canManage
    ? [...userColumns, { key: "actions", header: "Actions" }]
    : userColumns;
  const merchantCols = canManage
    ? [...merchantColumns, { key: "actions", header: "Actions" }]
    : merchantColumns;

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
              columns={userCols}
              rows={users.data.map((u) => ({
                email: u.email,
                name: u.name ?? "—",
                role: <StatusBadge label={u.role} tone={autoTone(u.role)} />,
                status: <StatusBadge label={u.status} tone={autoTone(u.status)} />,
                created: formatDateTime(u.createdAt),
                ...(canManage
                  ? {
                      actions: (
                        <div className="flex flex-wrap items-center gap-2">
                          <UserRoleControl userId={u.id} currentRole={u.role} />
                          <UserStatusControl userId={u.id} currentStatus={u.status} />
                          <DeleteUserButton userId={u.id} />
                        </div>
                      ),
                    }
                  : {}),
              }))}
            />
          )}
        </Card>
        <Card title="Merchants">
          {!merchants.ok ? (
            <UnavailableState />
          ) : (
            <DataTable
              columns={merchantCols}
              rows={merchants.data.map((m) => ({
                name: m.name,
                slug: m.slug,
                status: <StatusBadge label={m.status} tone={autoTone(m.status)} />,
                kyc: (() => {
                  const v = m.verifications[0];
                  if (!v || !v.documentUrl) return "—";
                  let cinNumber = "";
                  let fullName = "";
                  try {
                    const parsed = JSON.parse(v.notes ?? "{}") as {
                      cinNumber?: string;
                      fullName?: string;
                    };
                    cinNumber = parsed.cinNumber ?? "";
                    fullName = parsed.fullName ?? "";
                  } catch {
                    // ignore malformed notes
                  }
                  return (
                    <div className="space-y-0.5">
                      {fullName ? (
                        <p className="text-xs text-brand-900">{fullName}</p>
                      ) : null}
                      <p className="text-xs text-brand-900/60">
                        {m.owner?.email ?? "—"}
                      </p>
                      {cinNumber ? (
                        <p className="text-xs text-brand-900/60">CIN {cinNumber}</p>
                      ) : null}
                      <a
                        href={v.documentUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-xs font-medium text-brand-600 hover:underline"
                      >
                        View CIN ↗
                      </a>
                    </div>
                  );
                })(),
                created: formatDateTime(m.createdAt),
                ...(canManage
                  ? {
                      actions: (
                        <MerchantStatusControl merchantId={m.id} currentStatus={m.status} />
                      ),
                    }
                  : {}),
              }))}
            />
          )}
        </Card>
      </div>
    </div>
  );
}
