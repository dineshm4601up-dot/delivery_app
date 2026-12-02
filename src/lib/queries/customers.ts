import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { ActiveStatusValue } from "@/lib/constants";
import type { Customer, CustomerAddress, CustomerWithAddress } from "@/lib/types/domain";

export interface CustomerListFilters {
  search?: string;
  status?: ActiveStatusValue | "ALL";
  area?: string;
  city?: string;
}

type CustomerRowWithAddresses = Customer & {
  customer_addresses: CustomerAddress[];
};

function toCustomerWithAddress(row: CustomerRowWithAddresses): CustomerWithAddress {
  const { customer_addresses, ...customer } = row;
  const primary = customer_addresses.find((a) => a.is_primary) ?? customer_addresses[0] ?? null;
  return { ...customer, primary_address: primary };
}

export async function getCustomers(filters: CustomerListFilters = {}): Promise<CustomerWithAddress[]> {
  const supabase = await createClient();

  let query = supabase
    .from("customers")
    .select("*, customer_addresses(*)")
    .order("created_at", { ascending: false });

  if (filters.status && filters.status !== "ALL") {
    query = query.eq("status", filters.status);
  }
  if (filters.search) {
    query = query.or(
      `customer_name.ilike.%${filters.search}%,customer_code.ilike.%${filters.search}%,phone.ilike.%${filters.search}%`
    );
  }

  const { data, error } = await query;
  if (error) throw new Error(error.message);

  let results = (data ?? []).map(toCustomerWithAddress);

  if (filters.area) {
    results = results.filter((c) => c.primary_address?.area === filters.area);
  }
  if (filters.city) {
    results = results.filter((c) => c.primary_address?.city === filters.city);
  }

  return results;
}

export async function getCustomerById(id: string): Promise<CustomerWithAddress | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("customers")
    .select("*, customer_addresses(*)")
    .eq("id", id)
    .maybeSingle();

  if (error) throw new Error(error.message);
  if (!data) return null;

  return toCustomerWithAddress(data);
}

export async function getCustomerAreasAndCities(): Promise<{ areas: string[]; cities: string[] }> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("customer_addresses").select("area, city");
  if (error) throw new Error(error.message);

  const areas = new Set<string>();
  const cities = new Set<string>();
  for (const row of data ?? []) {
    if (row.area) areas.add(row.area);
    if (row.city) cities.add(row.city);
  }

  return { areas: [...areas].sort(), cities: [...cities].sort() };
}

export async function getActiveCustomers(): Promise<Pick<Customer, "id" | "customer_code" | "customer_name">[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("customers")
    .select("id, customer_code, customer_name")
    .eq("status", "ACTIVE")
    .order("customer_name", { ascending: true });

  if (error) throw new Error(error.message);
  return data ?? [];
}

export async function getActiveCustomersNotOnRoute(routeId: string): Promise<
  Pick<CustomerWithAddress, "id" | "customer_code" | "customer_name">[]
> {
  const supabase = await createClient();

  const { data: onRoute, error: onRouteError } = await supabase
    .from("route_customers")
    .select("customer_id")
    .eq("route_id", routeId);
  if (onRouteError) throw new Error(onRouteError.message);

  const excludedIds = (onRoute ?? []).map((r) => r.customer_id);

  let query = supabase
    .from("customers")
    .select("id, customer_code, customer_name")
    .eq("status", "ACTIVE")
    .order("customer_name", { ascending: true });

  if (excludedIds.length > 0) {
    query = query.not("id", "in", `(${excludedIds.join(",")})`);
  }

  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return data ?? [];
}
