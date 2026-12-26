import Link from "next/link";
import { guardAdminPage } from "@/lib/auth/page-guard";
import { hasPermission, type AdminRole } from "@/lib/auth/permissions";
import {
  listCategories,
  listLiveProducts,
  listProductsPendingModeration,
  listReviews,
} from "@/lib/admin/queries";
import { formatMinorUnits } from "@/lib/domain/money";
import { StarRating } from "@/components/star-rating";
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
import { ModerationControls } from "./moderation-controls";
import {
  CategoryRowControls,
  NewCategoryForm,
  ReviewModerationControls,
} from "../_components/forms";

const productColumns: TableColumn[] = [
  { key: "name", header: "Name" },
  { key: "price", header: "Price" },
  { key: "moderation", header: "Moderation" },
  { key: "created", header: "Created" },
  { key: "actions", header: "Actions" },
];

const liveColumns: TableColumn[] = [
  { key: "name", header: "Name" },
  { key: "price", header: "Price" },
  { key: "created", header: "Created" },
  { key: "actions", header: "Actions" },
];

const reviewColumns: TableColumn[] = [
  { key: "product", header: "Product" },
  { key: "rating", header: "Rating" },
  { key: "review", header: "Review" },
  { key: "buyer", header: "Buyer" },
  { key: "status", header: "Status" },
  { key: "actions", header: "Actions" },
];

function CoverLink({ productId }: { productId: string }) {
  return (
    <Link
      href={`/admin/catalog/${productId}/images`}
      className="text-xs font-medium text-brand-700 underline decoration-brand-300 underline-offset-4 hover:decoration-brand-600"
    >
      Cover &amp; images
    </Link>
  );
}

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

  const canManageCategories = hasPermission(guard.role as AdminRole, "admin.categories.manage");
  const canModerate = hasPermission(guard.role as AdminRole, "admin.catalog.moderate");

  const [pending, live, categories, reviews] = await Promise.all([
    listProductsPendingModeration(),
    listLiveProducts(),
    listCategories(),
    listReviews(),
  ]);

  return (
    <div>
      <PageHeader
        title="Catalog & Categories"
        description="Product moderation queue and category management. Moderation requires admin.catalog.moderate."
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
                actions: (
                  <div className="flex flex-col items-start gap-2">
                    <ModerationControls
                      productId={p.id}
                      status={p.status}
                      moderationStatus={p.moderationStatus}
                    />
                    <CoverLink productId={p.id} />
                  </div>
                ),
              }))}
            />
          )}
        </Card>

        <Card title="Live products (published & approved)">
          {!live.ok ? (
            <UnavailableState />
          ) : (
            <DataTable
              columns={liveColumns}
              rows={live.data.map((p) => ({
                name: p.name,
                price: formatMinorUnits(p.priceMinor, p.currency),
                created: formatDateTime(p.createdAt),
                actions: (
                  <div className="flex flex-col items-start gap-2">
                    <ModerationControls
                      productId={p.id}
                      status={p.status}
                      moderationStatus={p.moderationStatus}
                    />
                    <CoverLink productId={p.id} />
                  </div>
                ),
              }))}
            />
          )}
        </Card>

        <Card title="Categories">
          {canManageCategories ? (
            <div className="mb-4">
              <NewCategoryForm />
            </div>
          ) : null}
          {!categories.ok ? (
            <UnavailableState />
          ) : (
            <DataTable
              columns={
                canManageCategories
                  ? [
                      { key: "name", header: "Name" },
                      { key: "slug", header: "Slug" },
                      { key: "actions", header: "Actions" },
                    ]
                  : [
                      { key: "name", header: "Name" },
                      { key: "slug", header: "Slug" },
                      { key: "active", header: "Active" },
                    ]
              }
              rows={categories.data.map((c) => ({
                name: c.name,
                slug: c.slug,
                active: c.isActive ? "Yes" : "No",
                actions: canManageCategories ? (
                  <CategoryRowControls
                    category={{ id: c.id, name: c.name, isActive: c.isActive }}
                  />
                ) : null,
              }))}
            />
          )}
        </Card>

        <Card title="Reviews">
          {!reviews.ok ? (
            <UnavailableState />
          ) : (
            <DataTable
              columns={reviewColumns}
              rows={reviews.data.map((r) => ({
                product: r.product?.name ?? "—",
                rating: <StarRating value={r.rating} className="text-xs" />,
                review: (
                  <span className="block max-w-xs">
                    {r.title ? (
                      <span className="block font-medium">{r.title}</span>
                    ) : null}
                    <span className="text-brand-900/70">{r.body}</span>
                  </span>
                ),
                buyer: r.buyer.name ?? r.buyer.email,
                status: <StatusBadge label={r.status} tone={autoTone(r.status)} />,
                actions: canModerate ? (
                  <ReviewModerationControls reviewId={r.id} status={r.status} />
                ) : (
                  "—"
                ),
              }))}
            />
          )}
        </Card>
      </div>
    </div>
  );
}

