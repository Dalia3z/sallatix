import { guardAdminPage } from "@/lib/auth/page-guard";
import { listNotifications, listSupportTickets } from "@/lib/admin/queries";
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

const notificationColumns: TableColumn[] = [
  { key: "channel", header: "Channel" },
  { key: "type", header: "Type" },
  { key: "status", header: "Status" },
  { key: "title", header: "Title" },
  { key: "detail", header: "Last delivery attempt" },
  { key: "created", header: "Created" },
];

function describeLastAttempt(
  attempt: { success: boolean; error: string | null } | undefined,
): string {
  if (!attempt) return "—";
  if (attempt.success) return "delivered";
  return attempt.error ?? "failed";
}

const ticketColumns: TableColumn[] = [
  { key: "subject", header: "Subject" },
  { key: "status", header: "Status" },
  { key: "priority", header: "Priority" },
  { key: "created", header: "Created" },
];

export default async function AdminNotificationsPage() {
  const guard = await guardAdminPage("admin.notifications.view");
  if (guard.status !== "ok") {
    return (
      <UnauthorizedState
        reason={guard.status}
        missing={guard.status === "forbidden" ? guard.missing : undefined}
      />
    );
  }

  const [notifications, tickets] = await Promise.all([
    listNotifications(),
    listSupportTickets(),
  ]);

  return (
    <div>
      <PageHeader
        title="Notifications & Support"
        description="Notification delivery and support operations."
      />
      <div className="space-y-6">
        <Card title="Notifications">
          {!notifications.ok ? (
            <UnavailableState />
          ) : (
            <DataTable
              columns={notificationColumns}
              rows={notifications.data.map((n) => ({
                channel: n.channel,
                type: n.type,
                status: <StatusBadge label={n.status} tone={autoTone(n.status)} />,
                title: n.title,
                detail: describeLastAttempt(n.attempts[0]),
                created: formatDateTime(n.createdAt),
              }))}
            />
          )}
        </Card>
        <Card title="Support tickets">
          {!tickets.ok ? (
            <UnavailableState />
          ) : (
            <DataTable
              columns={ticketColumns}
              rows={tickets.data.map((t) => ({
                subject: t.subject,
                status: <StatusBadge label={t.status} tone={autoTone(t.status)} />,
                priority: (
                  <StatusBadge label={t.priority} tone={autoTone(t.priority)} />
                ),
                created: formatDateTime(t.createdAt),
              }))}
            />
          )}
        </Card>
      </div>
    </div>
  );
}
