import Link from "next/link";
import { Plus } from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { DataTable, type DataTableColumn } from "@/components/shared/DataTable";
import { AgentFilters } from "@/components/agents/AgentFilters";
import { Button } from "@/components/ui/button";
import { getAgents } from "@/lib/queries/agents";
import type { Profile } from "@/lib/types/domain";
import type { ActiveStatusValue } from "@/lib/constants";

export default async function AgentsPage({
  searchParams,
}: {
  searchParams: Promise<{ search?: string; status?: string }>;
}) {
  const params = await searchParams;
  const status = (params.status as ActiveStatusValue | "ALL" | undefined) ?? "ALL";

  const agents = await getAgents({ search: params.search, status });

  const columns: DataTableColumn<Profile>[] = [
    {
      key: "name",
      header: "Name",
      cell: (a) => (
        <Link href={`/admin/agents/${a.id}`} className="font-medium hover:underline">
          {a.full_name}
        </Link>
      ),
    },
    {
      key: "employee_code",
      header: "Employee Code",
      cell: (a) => <span className="font-mono text-xs text-muted-foreground">{a.employee_code ?? "-"}</span>,
    },
    { key: "phone", header: "Phone", cell: (a) => a.phone || "-" },
    { key: "status", header: "Status", cell: (a) => <StatusBadge status={a.status} /> },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Agents"
        description="Manage field agent accounts."
        actions={
          <Button asChild size="sm">
            <Link href="/admin/agents/new">
              <Plus className="size-4" />
              New Agent
            </Link>
          </Button>
        }
      />

      <AgentFilters />

      <DataTable
        columns={columns}
        data={agents}
        keyExtractor={(a) => a.id}
        emptyTitle="No agents found"
        emptyDescription="Try adjusting your search or filters, or create a new agent."
      />
    </div>
  );
}
