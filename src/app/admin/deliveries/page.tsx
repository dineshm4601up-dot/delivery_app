import { Package, CheckCircle2, Truck, Clock, XCircle } from "lucide-react";
import { PageHeader } from "@/components/shared/PageHeader";
import { StatCard } from "@/components/shared/StatCard";
import { DeliveriesTable } from "@/components/deliveries/DeliveriesTable";
import { DeliveryFilters } from "@/components/deliveries/DeliveryFilters";
import { getDeliveries } from "@/lib/queries/deliveries";
import { getRoutes } from "@/lib/queries/routes";
import { getActiveAgents } from "@/lib/queries/agents";
import type { DeliveryStatus } from "@/lib/types/database.types";

export default async function DeliveriesPage({
  searchParams,
}: {
  searchParams: Promise<{ search?: string; status?: string; date?: string; route?: string; agent?: string }>;
}) {
  const params = await searchParams;
  const status = (params.status as DeliveryStatus | "ALL" | undefined) ?? "ALL";
  const today = new Date().toISOString().slice(0, 10);

  const [deliveries, todaysDeliveries, routes, agents] = await Promise.all([
    getDeliveries({
      search: params.search,
      status,
      date: params.date,
      routeId: params.route,
      agentId: params.agent,
    }),
    getDeliveries({ date: today }),
    getRoutes(),
    getActiveAgents(),
  ]);

  const counts = {
    total: todaysDeliveries.length,
    delivered: todaysDeliveries.filter((d) => d.status === "DELIVERED").length,
    outForDelivery: todaysDeliveries.filter((d) => d.status === "OUT_FOR_DELIVERY").length,
    pending: todaysDeliveries.filter((d) => d.status === "PENDING" || d.status === "ASSIGNED").length,
    failed: todaysDeliveries.filter((d) => d.status === "FAILED").length,
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Deliveries" description="Monitor and assign today's deliveries." />

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        <StatCard label="Today's Deliveries" value={counts.total} icon={Package} />
        <StatCard label="Delivered" value={counts.delivered} icon={CheckCircle2} />
        <StatCard label="Out for Delivery" value={counts.outForDelivery} icon={Truck} />
        <StatCard label="Pending" value={counts.pending} icon={Clock} />
        <StatCard label="Failed" value={counts.failed} icon={XCircle} />
      </div>

      <DeliveryFilters routes={routes} agents={agents} />

      <DeliveriesTable data={deliveries} />
    </div>
  );
}
