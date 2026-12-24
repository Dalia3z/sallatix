import { guardAdminPage } from "@/lib/auth/page-guard";
import { listAIAgentExecutions } from "@/lib/admin/queries";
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

const columns: TableColumn[] = [
  { key: "agent", header: "Agent" },
  { key: "status", header: "Status" },
  { key: "model", header: "Model" },
  { key: "tokens", header: "Tokens (in/out)" },
  { key: "cost", header: "Cost" },
  { key: "created", header: "Created" },
];

export default async function AdminAiPage() {
  const guard = await guardAdminPage("admin.ai.view");
  if (guard.status !== "ok") {
    return (
      <UnauthorizedState
        reason={guard.status}
        missing={guard.status === "forbidden" ? guard.missing : undefined}
      />
    );
  }

  const executions = await listAIAgentExecutions();

  return (
    <div>
      <PageHeader
        title="AI Agents"
        description="Agent execution history, permissions, and cost monitoring. Agent management requires admin.ai.manage."
      />
      <div className="space-y-6">
        <Card title="Recent executions">
          {!executions.ok ? (
            <UnavailableState />
          ) : (
            <DataTable
              columns={columns}
              rows={executions.data.map((e) => ({
                agent: e.agent,
                status: <StatusBadge label={e.status} tone={autoTone(e.status)} />,
                model: e.model ?? "—",
                tokens: `${e.tokensIn} / ${e.tokensOut}`,
                cost: formatMinorUnits(e.costMinor, e.currency),
                created: formatDateTime(e.createdAt),
              }))}
            />
          )}
        </Card>
        <Card title="Provider status">
          <p className="text-sm text-brand-900/70">
            No AI model provider is configured. AI features remain disabled until
            a provider and usage/cost limits are configured server-side.
          </p>
        </Card>
      </div>
    </div>
  );
}
