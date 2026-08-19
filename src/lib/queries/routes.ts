import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { ActiveStatusValue } from "@/lib/constants";
import type { Customer, Profile, Route, RouteCustomer, RouteDetail, RouteListItem, RouteStop } from "@/lib/types/domain";

export interface RouteListFilters {
  search?: string;
  status?: ActiveStatusValue | "ALL";
}

interface RouteCountRow extends Route {
  route_customers: { count: number }[];
}

interface ActiveAssignmentRow {
  route_id: string;
  agent: Pick<Profile, "id" | "full_name"> | null;
}

export async function getRoutes(filters: RouteListFilters = {}): Promise<RouteListItem[]> {
  const supabase = await createClient();

  let query = supabase
    .from("routes")
    .select("*, route_customers(count)")
    .order("created_at", { ascending: false });

  if (filters.status && filters.status !== "ALL") {
    query = query.eq("status", filters.status);
  }
  if (filters.search) {
    query = query.ilike("route_name", `%${filters.search}%`);
  }

  const { data, error } = await query.returns<RouteCountRow[]>();
  if (error) throw new Error(error.message);

  const routeIds = data.map((r) => r.id);

  const { data: activeAssignments, error: assignError } = await supabase
    .from("agent_routes")
    .select("route_id, agent:profiles(id, full_name)")
    .eq("status", "ACTIVE")
    .in("route_id", routeIds.length ? routeIds : ["00000000-0000-0000-0000-000000000000"])
    .returns<ActiveAssignmentRow[]>();

  if (assignError) throw new Error(assignError.message);

  const agentByRoute = new Map<string, Pick<Profile, "id" | "full_name">>();
  for (const a of activeAssignments ?? []) {
    if (a.agent) agentByRoute.set(a.route_id, a.agent);
  }

  return data.map((row) => {
    const { route_customers, ...route } = row;
    return {
      ...route,
      customer_count: route_customers?.[0]?.count ?? 0,
      active_agent: agentByRoute.get(route.id) ?? null,
    };
  });
}

interface RouteCustomerJoinRow extends RouteCustomer {
  customer: Pick<Customer, "id" | "customer_code" | "customer_name" | "status">;
}

export async function getRouteById(id: string): Promise<RouteDetail | null> {
  const supabase = await createClient();

  const { data: route, error: routeError } = await supabase
    .from("routes")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (routeError) throw new Error(routeError.message);
  if (!route) return null;

  const { data: stopRows, error: stopsError } = await supabase
    .from("route_customers")
    .select("*, customer:customers(id, customer_code, customer_name, status)")
    .eq("route_id", id)
    .order("sequence_number", { ascending: true })
    .returns<RouteCustomerJoinRow[]>();
  if (stopsError) throw new Error(stopsError.message);

  const { data: activeAssignment, error: assignError } = await supabase
    .from("agent_routes")
    .select("agent:profiles(*)")
    .eq("route_id", id)
    .eq("status", "ACTIVE")
    .maybeSingle<{ agent: Profile | null }>();
  if (assignError) throw new Error(assignError.message);

  return {
    ...route,
    stops: (stopRows ?? []) as RouteStop[],
    active_agent: activeAssignment?.agent ?? null,
  };
}
