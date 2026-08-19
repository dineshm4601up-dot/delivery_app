import { notFound } from "next/navigation";
import { PageHeader } from "@/components/shared/PageHeader";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { EditAgentForm } from "@/components/agents/AgentForm";
import { AgentStatusToggle } from "@/components/agents/AgentStatusToggle";
import { getAgentById } from "@/lib/queries/agents";

export default async function AgentDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const agent = await getAgentById(id);

  if (!agent) notFound();

  return (
    <div className="space-y-6">
      <PageHeader
        title={agent.full_name}
        description={`Employee code ${agent.employee_code ?? "-"}`}
        actions={
          <div className="flex items-center gap-2">
            <StatusBadge status={agent.status} />
            <AgentStatusToggle id={agent.id} status={agent.status} />
          </div>
        }
      />
      <EditAgentForm agent={agent} />
    </div>
  );
}
