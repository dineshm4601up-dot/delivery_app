import "server-only";
import { createClient } from "@/lib/supabase/server";
import { getOrderById } from "@/lib/queries/orders";
import { getParcelsForDelivery } from "@/lib/queries/parcels";
import { getCustomerById } from "@/lib/queries/customers";
import type { DeliveryStatus, OrderStatus } from "@/lib/types/database.types";
import type {
  AgentDeliveryDetail,
  Customer,
  Delivery,
  DeliveryAttempt,
  DeliveryAttemptItem,
  DeliveryDetail,
  DeliveryListItem,
  Parcel,
  ProofOfDelivery,
  Profile,
  Route,
} from "@/lib/types/domain";

export interface DeliveryListFilters {
  search?: string;
  status?: DeliveryStatus | "ALL";
  date?: string;
  agentId?: string;
  routeId?: string;
}

interface DeliveryListRow extends Delivery {
  order: { id: string; order_number: string; status: OrderStatus; customer: Pick<Customer, "id" | "customer_code" | "customer_name"> };
  route: Pick<Route, "id" | "route_name"> | null;
  parcels: { count: number }[];
}

export async function getDeliveries(filters: DeliveryListFilters = {}): Promise<DeliveryListItem[]> {
  const supabase = await createClient();

  let query = supabase
    .from("deliveries")
    .select(
      "*, order:orders(id, order_number, status, customer:customers(id, customer_code, customer_name)), route:routes(id, route_name), parcels(count)"
    )
    .order("scheduled_date", { ascending: false });

  if (filters.status && filters.status !== "ALL") query = query.eq("status", filters.status);
  if (filters.date) query = query.eq("scheduled_date", filters.date);
  if (filters.routeId) query = query.eq("route_id", filters.routeId);

  const { data, error } = await query.returns<DeliveryListRow[]>();
  if (error) throw new Error(error.message);

  let rows = data ?? [];

  if (filters.search) {
    const s = filters.search.toLowerCase();
    rows = rows.filter(
      (r) => r.order.order_number.toLowerCase().includes(s) || r.order.customer.customer_name.toLowerCase().includes(s)
    );
  }

  const routeIds = [...new Set(rows.map((r) => r.route_id).filter((id): id is string => Boolean(id)))];
  const agentByRoute = new Map<string, Pick<Profile, "id" | "full_name">>();

  if (routeIds.length > 0) {
    const { data: assignments, error: assignError } = await supabase
      .from("agent_routes")
      .select("route_id, agent:profiles(id, full_name)")
      .eq("status", "ACTIVE")
      .in("route_id", routeIds)
      .returns<{ route_id: string; agent: Pick<Profile, "id" | "full_name"> | null }[]>();
    if (assignError) throw new Error(assignError.message);
    for (const a of assignments ?? []) {
      if (a.agent) agentByRoute.set(a.route_id, a.agent);
    }
  }

  let result: DeliveryListItem[] = rows.map((row) => {
    const { order, route, parcels, ...delivery } = row;
    return {
      ...delivery,
      order: { id: order.id, order_number: order.order_number, status: order.status },
      customer: order.customer,
      route,
      active_agent: delivery.route_id ? (agentByRoute.get(delivery.route_id) ?? null) : null,
      parcel_count: parcels?.[0]?.count ?? 0,
    };
  });

  if (filters.agentId) {
    result = result.filter((r) => r.active_agent?.id === filters.agentId);
  }

  return result;
}

export async function getDeliveryById(id: string): Promise<DeliveryDetail | null> {
  const supabase = await createClient();

  const { data: delivery, error } = await supabase
    .from("deliveries")
    .select("*, route:routes(id, route_name)")
    .eq("id", id)
    .maybeSingle<Delivery & { route: Pick<Route, "id" | "route_name"> | null }>();
  if (error) throw new Error(error.message);
  if (!delivery) return null;

  const { route, ...deliveryRow } = delivery;

  const order = await getOrderById(deliveryRow.order_id);
  if (!order) return null;

  let activeAgent: Pick<Profile, "id" | "full_name"> | null = null;
  if (deliveryRow.route_id) {
    const { data: assignment, error: assignError } = await supabase
      .from("agent_routes")
      .select("agent:profiles(id, full_name)")
      .eq("route_id", deliveryRow.route_id)
      .eq("status", "ACTIVE")
      .maybeSingle<{ agent: Pick<Profile, "id" | "full_name"> | null }>();
    if (assignError) throw new Error(assignError.message);
    activeAgent = assignment?.agent ?? null;
  }

  const parcels = await getParcelsForDelivery(id);

  const { data: attempts, error: attemptsError } = await supabase
    .from("delivery_attempts")
    .select("*")
    .eq("delivery_id", id)
    .order("attempt_number", { ascending: true })
    .returns<DeliveryAttempt[]>();
  if (attemptsError) throw new Error(attemptsError.message);

  return { ...deliveryRow, order, route, active_agent: activeAgent, parcels, attempts: attempts ?? [] };
}

/** Everything the agent execution screen needs for one delivery. RLS scopes this to the agent's own active route. */
export async function getAgentDeliveryDetail(deliveryId: string): Promise<AgentDeliveryDetail | null> {
  const supabase = await createClient();

  const { data: delivery, error } = await supabase
    .from("deliveries")
    .select("*")
    .eq("id", deliveryId)
    .maybeSingle<Delivery>();
  if (error) throw new Error(error.message);
  if (!delivery) return null;

  const order = await getOrderById(delivery.order_id);
  if (!order) return null;

  const customer = await getCustomerById(order.customer.id);
  if (!customer) return null;

  const { data: parcels, error: parcelsError } = await supabase
    .from("parcels")
    .select("*")
    .eq("delivery_id", deliveryId)
    .returns<Parcel[]>();
  if (parcelsError) throw new Error(parcelsError.message);

  const { data: attempt, error: attemptError } = await supabase
    .from("delivery_attempts")
    .select("*")
    .eq("delivery_id", deliveryId)
    .order("attempt_number", { ascending: false })
    .limit(1)
    .maybeSingle<DeliveryAttempt>();
  if (attemptError) throw new Error(attemptError.message);

  let latestAttempt: AgentDeliveryDetail["latest_attempt"] = null;
  if (attempt) {
    const { data: items, error: itemsError } = await supabase
      .from("delivery_attempt_items")
      .select("*")
      .eq("delivery_attempt_id", attempt.id)
      .returns<DeliveryAttemptItem[]>();
    if (itemsError) throw new Error(itemsError.message);

    const { data: proof, error: proofError } = await supabase
      .from("proof_of_delivery")
      .select("*")
      .eq("delivery_attempt_id", attempt.id)
      .maybeSingle<ProofOfDelivery>();
    if (proofError) throw new Error(proofError.message);

    latestAttempt = { ...attempt, items: items ?? [], proof: proof ?? null };
  }

  return { ...delivery, order, customer, parcels: parcels ?? [], latest_attempt: latestAttempt };
}

/** Keyed by customer_id, for the delivery-status badge on each /agent/route stop. */
export async function getDeliveriesForRouteToday(
  routeId: string,
  date: string
): Promise<Map<string, Pick<Delivery, "id" | "status">>> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("deliveries")
    .select("id, status, order:orders(customer_id)")
    .eq("route_id", routeId)
    .eq("scheduled_date", date)
    .returns<{ id: string; status: DeliveryStatus; order: { customer_id: string } }[]>();
  if (error) throw new Error(error.message);

  const map = new Map<string, Pick<Delivery, "id" | "status">>();
  for (const row of data ?? []) {
    map.set(row.order.customer_id, { id: row.id, status: row.status });
  }
  return map;
}
