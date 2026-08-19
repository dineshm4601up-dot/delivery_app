import { PageHeader } from "@/components/shared/PageHeader";
import { CreateAgentForm } from "@/components/agents/AgentForm";

export default function NewAgentPage() {
  return (
    <div className="space-y-6">
      <PageHeader title="New Agent" description="Create a field agent account." />
      <CreateAgentForm />
    </div>
  );
}
