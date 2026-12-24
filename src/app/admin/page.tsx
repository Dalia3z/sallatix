import { guardAdminPage } from "@/lib/auth/page-guard";
import { getDashboardMetrics } from "@/lib/admin/queries";
import {
  PageHeader,
  StatCard,
  UnauthorizedState,
  UnavailableState,
} from "./_components/ui";

export default async function AdminDashboardPage() {
  const guard = await guardAdminPage("admin.dashboard.view");
  if (guard.status !== "ok") {
    return (
      <UnauthorizedState
        reason={guard.status}
        missing={guard.status === "forbidden" ? guard.missing : undefined}
      />
    );
  }

  const metrics = await getDashboardMetrics();

  return (
    <div>
      <PageHeader
        title="Dashboard"
        description="Platform health overview. Metrics are computed from live data only; unavailable sources are shown, never fabricated."
      />
      {!metrics.ok ? (
        <UnavailableState />
      ) : (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
          <StatCard label="Users" value={metrics.data.users} />
          <StatCard label="Merchants" value={metrics.data.merchants} />
          <StatCard label="Products" value={metrics.data.products} />
          <StatCard label="Pending moderation" value={metrics.data.pendingModeration} />
          <StatCard label="Orders" value={metrics.data.orders} />
          <StatCard label="Open orders" value={metrics.data.openOrders} />
          <StatCard label="Shipments" value={metrics.data.shipments} />
          <StatCard label="Open disputes" value={metrics.data.openDisputes} />
          <StatCard label="Open returns" value={metrics.data.openReturns} />
          <StatCard label="Pending settlements" value={metrics.data.pendingSettlements} />
          <StatCard label="Carriers" value={metrics.data.carriers} />
          <StatCard label="Failed jobs" value={metrics.data.failedJobs} />
        </div>
      )}
    </div>
  );
}
