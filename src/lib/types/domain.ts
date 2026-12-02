import type { Database } from "@/lib/types/database.types";

export type Customer = Database["public"]["Tables"]["customers"]["Row"];
export type CustomerAddress = Database["public"]["Tables"]["customer_addresses"]["Row"];
export type Product = Database["public"]["Tables"]["products"]["Row"];
export type ProductCategory = Database["public"]["Tables"]["product_categories"]["Row"];
export type Profile = Database["public"]["Tables"]["profiles"]["Row"];
export type Route = Database["public"]["Tables"]["routes"]["Row"];
export type RouteCustomer = Database["public"]["Tables"]["route_customers"]["Row"];
export type AgentRoute = Database["public"]["Tables"]["agent_routes"]["Row"];
export type Order = Database["public"]["Tables"]["orders"]["Row"];
export type OrderItem = Database["public"]["Tables"]["order_items"]["Row"];
export type Delivery = Database["public"]["Tables"]["deliveries"]["Row"];
export type Parcel = Database["public"]["Tables"]["parcels"]["Row"];
export type ParcelItem = Database["public"]["Tables"]["parcel_items"]["Row"];
export type DeliveryAttempt = Database["public"]["Tables"]["delivery_attempts"]["Row"];
export type DeliveryAttemptItem = Database["public"]["Tables"]["delivery_attempt_items"]["Row"];
export type ProofOfDelivery = Database["public"]["Tables"]["proof_of_delivery"]["Row"];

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

export type OrderItemWithProduct = OrderItem & {
  product: Pick<Product, "id" | "product_code" | "product_name" | "unit">;
};

export type OrderListItem = Order & {
  customer: Pick<Customer, "id" | "customer_code" | "customer_name">;
  item_count: number;
};

export type OrderDetail = Order & {
  customer: Pick<Customer, "id" | "customer_code" | "customer_name" | "phone">;
  items: OrderItemWithProduct[];
  delivery: Delivery | null;
};

export type ParcelWithItems = Parcel & {
  items: (ParcelItem & { order_item: OrderItemWithProduct })[];
};

export type DeliveryListItem = Delivery & {
  order: Pick<Order, "id" | "order_number" | "status">;
  customer: Pick<Customer, "id" | "customer_code" | "customer_name">;
  route: Pick<Route, "id" | "route_name"> | null;
  active_agent: Pick<Profile, "id" | "full_name"> | null;
  parcel_count: number;
};

export type DeliveryDetail = Delivery & {
  order: OrderDetail;
  route: Pick<Route, "id" | "route_name"> | null;
  active_agent: Pick<Profile, "id" | "full_name"> | null;
  parcels: ParcelWithItems[];
  attempts: DeliveryAttempt[];
};

/** What the agent's execution screen needs: the delivery plus everything to scan/verify/complete it. */
export type AgentDeliveryDetail = Delivery & {
  order: OrderDetail;
  customer: CustomerWithAddress;
  parcels: Parcel[];
  latest_attempt: (DeliveryAttempt & { items: DeliveryAttemptItem[]; proof: ProofOfDelivery | null }) | null;
};
