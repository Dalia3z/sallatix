import { guardAdminPage } from "@/lib/auth/page-guard";
import {
  getOrdersByStatus,
  getProductsByCategory,
  getReportMetrics,
  getRevenueByDay,
  getTopProducts,
  getUsersByRole,
} from "@/lib/admin/reports";
import { formatMinorUnits } from "@/lib/domain/money";
import { BarChart, LineChart } from "@/components/charts";
import {
  Card,
  PageHeader,
  StatCard,
  UnauthorizedState,
  UnavailableState,
} from "../_components/ui";

export default async function AdminReportsPage() {
  const guard = await guardAdminPage("admin.reports.view");
  if (guard.status !== "ok") {
    return (
      <UnauthorizedState
        reason={guard.status}
        missing={guard.status === "forbidden" ? guard.missing : undefined}
      />
    );
  }

  const [metrics, revenue, ordersByStatus, productsByCategory, usersByRole, topProducts] =
    await Promise.all([
      getReportMetrics(),
      getRevenueByDay(14),
      getOrdersByStatus(),
      getProductsByCategory(),
      getUsersByRole(),
      getTopProducts(6),
    ]);

  const m = metrics.ok ? metrics.data : null;

  return (
    <div>
      <PageHeader
        title="Reports & Analytics"
        description="Platform performance at a glance — computed from live data."
      />

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-6">
        <StatCard
          label="Revenue"
          value={m ? formatMinorUnits(m.revenueMinor, "MAD") : "—"}
          hint="Delivered"
        />
        <StatCard label="Orders" value={m ? String(m.orders) : "—"} />
        <StatCard label="Products" value={m ? String(m.products) : "—"} />
        <StatCard label="Users" value={m ? String(m.users) : "—"} />
        <StatCard label="Merchants" value={m ? String(m.merchants) : "—"} />
        <StatCard label="Reviews" value={m ? String(m.reviews) : "—"} />
      </div>

      <div className="mt-6">
        <Card title="Revenue — last 14 days">
          {revenue.ok ? <LineChart data={revenue.data} /> : <UnavailableState />}
        </Card>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card title="Orders by status">
          {ordersByStatus.ok ? <BarChart data={ordersByStatus.data} /> : <UnavailableState />}
        </Card>
        <Card title="Products by category">
          {productsByCategory.ok ? (
            <BarChart data={productsByCategory.data} />
          ) : (
            <UnavailableState />
          )}
        </Card>
        <Card title="Users by role">
          {usersByRole.ok ? <BarChart data={usersByRole.data} /> : <UnavailableState />}
        </Card>
        <Card title="Top products (by order count)">
          {!topProducts.ok ? (
            <UnavailableState />
          ) : topProducts.data.length === 0 ? (
            <p className="text-sm text-brand-900/60">No orders yet.</p>
          ) : (
            <ul className="divide-y divide-brand-100">
              {topProducts.data.map((p) => (
                <li key={p.name} className="flex items-center justify-between py-2.5 text-sm">
                  <span className="truncate font-medium text-brand-950">{p.name}</span>
                  <span className="shrink-0 text-brand-900/60">
                    {p.orders} order{p.orders === 1 ? "" : "s"} · {p.units} unit
                    {p.units === 1 ? "" : "s"}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
