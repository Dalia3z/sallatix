import { guardAdminPage } from "@/lib/auth/page-guard";
import { listCategories, listProductsPendingModeration } from "@/lib/admin/queries";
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

const productColumns: TableColumn[] = [
  { key: "name", header: "Name" },
  { key: "price", header: "Price" },
  { key: "moderation", header: "Moderation" },
  { key: "created", header: "Created" },
];

const categoryColumns: TableColumn[] = [
  { key: "name", header: "Name" },
  { key: "slug", header: "Slug" },
  { key: "active", header: "Active" },
];

export default async function AdminCatalogPage() {
  const guard = await guardAdminPage("admin.catalog.view");
  if (guard.status !== "ok") {
    return (
      <UnauthorizedState
        reason={guard.status}
        missing={guard.status === "forbidden" ? guard.missing : undefined}
      />
    );
  }

  const [pending, categories] = await Promise.all([
    listProductsPendingModeration(),
    listCategories(),
  ]);

  return (
    <div>
      <PageHeader
        title="Catalog & Categories"
        description="Product moderation queue and category management. Approve/reject requires admin.catalog.moderate."
      />
      <div className="space-y-6">
        <Card title="Products awaiting moderation">
          {!pending.ok ? (
            <UnavailableState />
          ) : (
            <DataTable
              columns={productColumns}
              rows={pending.data.map((p) => ({
                name: p.name,
                price: formatMinorUnits(p.priceMinor, p.currency),
                moderation: (
                  <StatusBadge label={p.moderationStatus} tone={autoTone(p.moderationStatus)} />
                ),
                created: formatDateTime(p.createdAt),
              }))}
            />
          )}
        </Card>
        <Card title="Categories">
          {!categories.ok ? (
            <UnavailableState />
          ) : (
            <DataTable
              columns={categoryColumns}
              rows={categories.data.map((c) => ({
                name: c.name,
                slug: c.slug,
                active: c.isActive ? "Yes" : "No",
              }))}
            />
          )}
        </Card>
      </div>
    </div>
  );
}
