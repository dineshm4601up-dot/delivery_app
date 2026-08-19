import type { Database } from "@/lib/types/database.types";

export type Customer = Database["public"]["Tables"]["customers"]["Row"];
export type CustomerAddress = Database["public"]["Tables"]["customer_addresses"]["Row"];
export type Product = Database["public"]["Tables"]["products"]["Row"];
export type ProductCategory = Database["public"]["Tables"]["product_categories"]["Row"];
export type Profile = Database["public"]["Tables"]["profiles"]["Row"];
export type Route = Database["public"]["Tables"]["routes"]["Row"];
export type RouteCustomer = Database["public"]["Tables"]["route_customers"]["Row"];
export type AgentRoute = Database["public"]["Tables"]["agent_routes"]["Row"];

export type CustomerWithAddress = Customer & {
  primary_address: CustomerAddress | null;
};

export type ProductWithCategory = Product & {
  category: Pick<ProductCategory, "id" | "name"> | null;
};

export type RouteListItem = Route & {
  customer_count: number;
  active_agent: Pick<Profile, "id" | "full_name"> | null;
};

export type RouteStop = RouteCustomer & {
  customer: Pick<Customer, "id" | "customer_code" | "customer_name" | "status">;
};

export type RouteDetail = Route & {
  stops: RouteStop[];
  active_agent: Profile | null;
};
