import { notFound } from "next/navigation";
import { PageHeader } from "@/components/shared/PageHeader";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { RouteForm } from "@/components/routes/RouteForm";
import { RouteStatusToggle } from "@/components/routes/RouteStatusToggle";
import { AgentAssignSelect } from "@/components/routes/AgentAssignSelect";
import { RouteCustomerList } from "@/components/routes/RouteCustomerList";
import { getRouteById } from "@/lib/queries/routes";
import { getActiveAgents } from "@/lib/queries/agents";
import { getActiveCustomersNotOnRoute } from "@/lib/queries/customers";

export default async function RouteDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const route = await getRouteById(id);

  if (!route) notFound();

  const [availableAgents, candidates] = await Promise.all([
    getActiveAgents(),
    getActiveCustomersNotOnRoute(id),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader
        title={route.route_name}
        description={route.description ?? undefined}
        actions={
          <div className="flex items-center gap-2">
            <StatusBadge status={route.status} />
            <RouteStatusToggle id={route.id} status={route.status} />
          </div>
        }
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <RouteForm route={route} />
        <AgentAssignSelect routeId={route.id} activeAgent={route.active_agent} availableAgents={availableAgents} />
      </div>

      <RouteCustomerList routeId={route.id} stops={route.stops} candidates={candidates} />
    </div>
  );
}
