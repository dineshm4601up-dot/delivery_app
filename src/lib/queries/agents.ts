import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { ActiveStatusValue } from "@/lib/constants";
import type { Profile } from "@/lib/types/domain";

export interface AgentListFilters {
  search?: string;
  status?: ActiveStatusValue | "ALL";
}

export async function getAgents(filters: AgentListFilters = {}): Promise<Profile[]> {
  const supabase = await createClient();

  let query = supabase
    .from("profiles")
    .select("*")
    .eq("role", "AGENT")
    .order("created_at", { ascending: false });

  if (filters.status && filters.status !== "ALL") {
    query = query.eq("status", filters.status);
  }
  if (filters.search) {
    query = query.or(
      `full_name.ilike.%${filters.search}%,employee_code.ilike.%${filters.search}%,phone.ilike.%${filters.search}%`
    );
  }

  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return data ?? [];
}

export async function getAgentById(id: string): Promise<Profile | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", id)
    .eq("role", "AGENT")
    .maybeSingle();

  if (error) throw new Error(error.message);
  return data ?? null;
}

export async function getActiveAgents(): Promise<Pick<Profile, "id" | "full_name" | "employee_code">[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("id, full_name, employee_code")
    .eq("role", "AGENT")
    .eq("status", "ACTIVE")
    .order("full_name", { ascending: true });

  if (error) throw new Error(error.message);
  return data ?? [];
}
