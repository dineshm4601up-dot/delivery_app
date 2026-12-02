import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { OrderStatus } from "@/lib/types/database.types";
import type { Delivery, OrderDetail, OrderItemWithProduct, OrderListItem } from "@/lib/types/domain";

export interface OrderListFilters {
  search?: string;
  status?: OrderStatus | "ALL";
}

interface OrderListRow extends OrderListItem {
  order_items: { count: number }[];
}

export async function getOrders(filters: OrderListFilters = {}): Promise<OrderListItem[]> {
  const supabase = await createClient();

  let query = supabase
    .from("orders")
    .select("*, customer:customers(id, customer_code, customer_name), order_items(count)")
    .order("created_at", { ascending: false });

  if (filters.status && filters.status !== "ALL") {
    query = query.eq("status", filters.status);
  }
  if (filters.search) {
    query = query.ilike("order_number", `%${filters.search}%`);
  }

  const { data, error } = await query.returns<OrderListRow[]>();
  if (error) throw new Error(error.message);

  return (data ?? []).map((row) => {
    const { order_items, ...order } = row;
    return { ...order, item_count: order_items?.[0]?.count ?? 0 };
  });
}

interface OrderDetailRow {
  id: string;
  order_number: string;
  customer_id: string;
  status: OrderStatus;
  remarks: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  customer: OrderDetail["customer"];
  order_items: OrderItemWithProduct[];
}

export async function getOrderById(id: string): Promise<OrderDetail | null> {
  const supabase = await createClient();

  const { data: order, error: orderError } = await supabase
    .from("orders")
    .select("*, customer:customers(id, customer_code, customer_name, phone), order_items(*, product:products(id, product_code, product_name, unit))")
    .eq("id", id)
    .maybeSingle<OrderDetailRow>();
  if (orderError) throw new Error(orderError.message);
  if (!order) return null;

  const { data: delivery, error: deliveryError } = await supabase
    .from("deliveries")
    .select("*")
    .eq("order_id", id)
    .maybeSingle<Delivery>();
  if (deliveryError) throw new Error(deliveryError.message);

  const { order_items, ...rest } = order;
  return { ...rest, items: order_items ?? [], delivery: delivery ?? null };
}
