import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/lib/types/domain";

export async function getCurrentProfile(): Promise<Profile | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data, error } = await supabase.from("profiles").select("*").eq("id", user.id).maybeSingle();
  if (error) throw new Error(error.message);
  return data;
}

export async function getAgentAssignedRouteId(agentId: string): Promise<string | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("agent_routes")
    .select("route_id")
    .eq("agent_id", agentId)
    .eq("status", "ACTIVE")
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data?.route_id ?? null;
}
