import Link from "next/link";
import { MapPin, ChevronRight } from "lucide-react";
import { EmptyState } from "@/components/shared/EmptyState";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { WorkflowBadge } from "@/components/shared/WorkflowBadge";
import { getCurrentProfile, getAgentAssignedRouteId } from "@/lib/queries/profile";
import { getRouteById } from "@/lib/queries/routes";
import { getDeliveriesForRouteToday } from "@/lib/queries/deliveries";
import { DELIVERY_STATUS_META } from "@/lib/constants";

export default async function AgentRoutePage() {
  const profile = await getCurrentProfile();
  const routeId = profile ? await getAgentAssignedRouteId(profile.id) : null;
  const route = routeId ? await getRouteById(routeId) : null;

  if (!route) {
    return (
      <EmptyState
        title="No route assigned"
        description="You don't have an active route right now. Check back later or contact your admin."
      />
    );
  }

  const today = new Date().toISOString().slice(0, 10);
  const deliveriesByCustomer = await getDeliveriesForRouteToday(route.id, today);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-lg font-semibold">{route.route_name}</h1>
        {route.description ? <p className="text-sm text-muted-foreground">{route.description}</p> : null}
      </div>

      {route.stops.length === 0 ? (
        <EmptyState title="No customers on this route yet" />
      ) : (
        <ol className="space-y-2">
          {route.stops.map((stop) => {
            const delivery = deliveriesByCustomer.get(stop.customer.id);
            const href = delivery ? `/agent/deliveries/${delivery.id}` : `/agent/customers/${stop.customer.id}`;
            return (
              <li key={stop.id}>
                <Link href={href} className="flex items-center gap-3 rounded-lg border bg-card p-3 active:bg-muted">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
                    {stop.sequence_number}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{stop.customer.customer_name}</p>
                    <p className="truncate text-xs text-muted-foreground">{stop.customer.customer_code}</p>
                  </div>
                  {delivery ? (
                    <WorkflowBadge
                      label={DELIVERY_STATUS_META[delivery.status].label}
                      tone={DELIVERY_STATUS_META[delivery.status].tone}
                    />
                  ) : (
                    <StatusBadge status={stop.customer.status} />
                  )}
                  <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
                </Link>
              </li>
            );
          })}
        </ol>
      )}

      <p className="flex items-center gap-1.5 pt-2 text-xs text-muted-foreground">
        <MapPin className="size-3.5" />
        Stops are shown in visit order.
      </p>
    </div>
  );
}
