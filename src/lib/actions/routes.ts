"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { routeFormSchema, type RouteFormValues } from "@/lib/validations/route";
import { actionError, type ActionResult } from "@/lib/actions/types";
import type { ActiveStatusValue } from "@/lib/constants";

function revalidateRoute(id?: string) {
  revalidatePath("/admin/routes");
  revalidatePath("/admin/dashboard");
  if (id) revalidatePath(`/admin/routes/${id}`);
}

export async function createRoute(values: RouteFormValues): Promise<ActionResult<{ id: string }>> {
  const parsed = routeFormSchema.safeParse(values);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? "Invalid route data" };
  }
  const v = parsed.data;

  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("routes")
      .insert({ route_name: v.route_name, description: v.description || null, status: v.status })
      .select("id")
      .single();

    if (error) throw new Error(error.message);

    revalidateRoute();
    return { success: true, data: { id: data.id as string } };
  } catch (error) {
    return actionError(error, "Failed to create route");
  }
}

export async function updateRoute(id: string, values: RouteFormValues): Promise<ActionResult> {
  const parsed = routeFormSchema.safeParse(values);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? "Invalid route data" };
  }
  const v = parsed.data;

  try {
    const supabase = await createClient();
    const { error } = await supabase
      .from("routes")
      .update({ route_name: v.route_name, description: v.description || null, status: v.status })
      .eq("id", id);

    if (error) throw new Error(error.message);

    revalidateRoute(id);
    return { success: true, data: undefined };
  } catch (error) {
    return actionError(error, "Failed to update route");
  }
}

export async function setRouteStatus(id: string, status: ActiveStatusValue): Promise<ActionResult> {
  try {
    const supabase = await createClient();
    const { error } = await supabase.from("routes").update({ status }).eq("id", id);
    if (error) throw new Error(error.message);

    revalidateRoute(id);
    return { success: true, data: undefined };
  } catch (error) {
    return actionError(error, "Failed to update route status");
  }
}

export async function addRouteCustomer(routeId: string, customerId: string): Promise<ActionResult> {
  try {
    const supabase = await createClient();

    const { data: maxRow, error: maxError } = await supabase
      .from("route_customers")
      .select("sequence_number")
      .eq("route_id", routeId)
      .order("sequence_number", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (maxError) throw new Error(maxError.message);

    const nextSequence = (maxRow?.sequence_number ?? 0) + 1;

    const { error } = await supabase
      .from("route_customers")
      .insert({ route_id: routeId, customer_id: customerId, sequence_number: nextSequence });

    if (error) throw new Error(error.message);

    revalidateRoute(routeId);
    return { success: true, data: undefined };
  } catch (error) {
    return actionError(error, "Failed to add customer to route");
  }
}

export async function removeRouteCustomer(routeCustomerId: string, routeId: string): Promise<ActionResult> {
  try {
    const supabase = await createClient();
    const { error } = await supabase.from("route_customers").delete().eq("id", routeCustomerId);
    if (error) throw new Error(error.message);

    revalidateRoute(routeId);
    return { success: true, data: undefined };
  } catch (error) {
    return actionError(error, "Failed to remove customer from route");
  }
}

export async function moveRouteCustomer(
  routeCustomerId: string,
  direction: "up" | "down",
  routeId: string
): Promise<ActionResult> {
  try {
    const supabase = await createClient();
    const { error } = await supabase.rpc("move_route_customer", {
      p_route_customer_id: routeCustomerId,
      p_direction: direction,
    });
    if (error) throw new Error(error.message);

    revalidateRoute(routeId);
    return { success: true, data: undefined };
  } catch (error) {
    return actionError(error, "Failed to reorder route stop");
  }
}

export async function assignAgentToRoute(routeId: string, agentId: string): Promise<ActionResult> {
  try {
    const supabase = await createClient();

    const { error: deactivateError } = await supabase
      .from("agent_routes")
      .update({ status: "INACTIVE" })
      .eq("route_id", routeId)
      .eq("status", "ACTIVE");
    if (deactivateError) throw new Error(deactivateError.message);

    const { error: insertError } = await supabase
      .from("agent_routes")
      .insert({ route_id: routeId, agent_id: agentId, status: "ACTIVE" });
    if (insertError) throw new Error(insertError.message);

    revalidateRoute(routeId);
    return { success: true, data: undefined };
  } catch (error) {
    return actionError(error, "Failed to assign agent to route");
  }
}

export async function unassignAgentFromRoute(routeId: string): Promise<ActionResult> {
  try {
    const supabase = await createClient();
    const { error } = await supabase
      .from("agent_routes")
      .update({ status: "INACTIVE" })
      .eq("route_id", routeId)
      .eq("status", "ACTIVE");
    if (error) throw new Error(error.message);

    revalidateRoute(routeId);
    return { success: true, data: undefined };
  } catch (error) {
    return actionError(error, "Failed to unassign agent");
  }
}
