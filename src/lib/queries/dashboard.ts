import "server-only";
import { createClient } from "@/lib/supabase/server";

export interface DashboardStats {
  totalCustomers: number;
  totalAgents: number;
  activeRoutes: number;
  todaysAssignedCustomers: number;
}

/**
 * "Today's Assigned Customers" = distinct customers on routes that are both
 * ACTIVE and currently staffed by an ACTIVE agent assignment. Part 1 has no
 * calendar/schedule table, so this reflects the current standing assignment
 * rather than a specific date.
 */
export async function getDashboardStats(): Promise<DashboardStats> {
  const supabase = await createClient();

  const [{ count: totalCustomers }, { count: totalAgents }, { data: activeRouteRows }] = await Promise.all([
    supabase.from("customers").select("*", { count: "exact", head: true }),
    supabase.from("profiles").select("*", { count: "exact", head: true }).eq("role", "AGENT"),
    supabase.from("routes").select("id").eq("status", "ACTIVE"),
  ]);

  const activeRouteIds = (activeRouteRows ?? []).map((r) => r.id);

  let todaysAssignedCustomers = 0;

  if (activeRouteIds.length > 0) {
    const { data: assignments, error: assignError } = await supabase
      .from("agent_routes")
      .select("route_id")
      .eq("status", "ACTIVE")
      .in("route_id", activeRouteIds);
    if (assignError) throw new Error(assignError.message);

    const staffedRouteIds = [...new Set((assignments ?? []).map((a) => a.route_id))];

    if (staffedRouteIds.length > 0) {
      const { data: routeCustomers, error: rcError } = await supabase
        .from("route_customers")
        .select("customer_id")
        .in("route_id", staffedRouteIds);
      if (rcError) throw new Error(rcError.message);

      todaysAssignedCustomers = new Set((routeCustomers ?? []).map((r) => r.customer_id)).size;
    }
  }

  return {
    totalCustomers: totalCustomers ?? 0,
    totalAgents: totalAgents ?? 0,
    activeRoutes: activeRouteIds.length,
    todaysAssignedCustomers,
  };
}
