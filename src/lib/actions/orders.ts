"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { orderFormSchema, type OrderFormValues } from "@/lib/validations/order";
import { actionError, type ActionResult } from "@/lib/actions/types";

function revalidateOrders(id?: string) {
  revalidatePath("/admin/orders");
  revalidatePath("/admin/dashboard");
  if (id) revalidatePath(`/admin/orders/${id}`);
}

export async function createOrder(values: OrderFormValues): Promise<ActionResult<{ id: string }>> {
  const parsed = orderFormSchema.safeParse(values);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? "Invalid order data" };
  }
  const v = parsed.data;

  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    const { data: order, error: orderError } = await supabase
      .from("orders")
      .insert({ customer_id: v.customer_id, remarks: v.remarks || null, created_by: user?.id ?? null })
      .select("id")
      .single();
    if (orderError) throw new Error(orderError.message);

    const { error: itemsError } = await supabase.from("order_items").insert(
      v.items.map((item) => ({
        order_id: order.id as string,
        product_id: item.product_id,
        quantity: item.quantity,
        unit_price: item.unit_price,
      }))
    );
    if (itemsError) throw new Error(itemsError.message);

    revalidateOrders();
    return { success: true, data: { id: order.id as string } };
  } catch (error) {
    return actionError(error, "Failed to create order");
  }
}

export async function updateOrder(id: string, values: OrderFormValues): Promise<ActionResult> {
  const parsed = orderFormSchema.safeParse(values);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? "Invalid order data" };
  }
  const v = parsed.data;

  try {
    const supabase = await createClient();

    const { data: existing, error: existingError } = await supabase
      .from("orders")
      .select("status")
      .eq("id", id)
      .single();
    if (existingError) throw new Error(existingError.message);
    if (existing.status !== "DRAFT") {
      throw new Error("Only draft orders can be edited");
    }

    const { error: orderError } = await supabase
      .from("orders")
      .update({ customer_id: v.customer_id, remarks: v.remarks || null })
      .eq("id", id);
    if (orderError) throw new Error(orderError.message);

    const { error: deleteError } = await supabase.from("order_items").delete().eq("order_id", id);
    if (deleteError) throw new Error(deleteError.message);

    const { error: itemsError } = await supabase.from("order_items").insert(
      v.items.map((item) => ({
        order_id: id,
        product_id: item.product_id,
        quantity: item.quantity,
        unit_price: item.unit_price,
      }))
    );
    if (itemsError) throw new Error(itemsError.message);

    revalidateOrders(id);
    return { success: true, data: undefined };
  } catch (error) {
    return actionError(error, "Failed to update order");
  }
}

export async function confirmOrder(id: string): Promise<ActionResult> {
  try {
    const supabase = await createClient();

    const { data: existing, error: existingError } = await supabase
      .from("orders")
      .select("status")
      .eq("id", id)
      .single();
    if (existingError) throw new Error(existingError.message);
    if (existing.status !== "DRAFT") throw new Error("Only draft orders can be confirmed");

    const { error } = await supabase.from("orders").update({ status: "CONFIRMED" }).eq("id", id);
    if (error) throw new Error(error.message);

    revalidateOrders(id);
    return { success: true, data: undefined };
  } catch (error) {
    return actionError(error, "Failed to confirm order");
  }
}

export async function cancelOrder(id: string): Promise<ActionResult> {
  try {
    const supabase = await createClient();

    const { data: existing, error: existingError } = await supabase
      .from("orders")
      .select("status")
      .eq("id", id)
      .single();
    if (existingError) throw new Error(existingError.message);
    if (existing.status !== "DRAFT" && existing.status !== "CONFIRMED") {
      throw new Error("Only draft or confirmed orders can be cancelled");
    }

    const { error } = await supabase.from("orders").update({ status: "CANCELLED" }).eq("id", id);
    if (error) throw new Error(error.message);

    revalidateOrders(id);
    return { success: true, data: undefined };
  } catch (error) {
    return actionError(error, "Failed to cancel order");
  }
}
