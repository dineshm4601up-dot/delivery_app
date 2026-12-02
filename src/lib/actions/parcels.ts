"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { actionError, type ActionResult } from "@/lib/actions/types";

function revalidateOrderAndDelivery(orderId: string, deliveryId?: string) {
  revalidatePath("/admin/orders");
  revalidatePath(`/admin/orders/${orderId}`);
  revalidatePath("/admin/deliveries");
  if (deliveryId) revalidatePath(`/admin/deliveries/${deliveryId}`);
}

/**
 * Creates the delivery row for this order if it doesn't exist yet, then
 * generates one parcel covering every order line item (Phase 1 default: one
 * parcel per order). Moves the order from CONFIRMED to DISPATCHED.
 */
export async function generateParcels(orderId: string): Promise<ActionResult<{ deliveryId: string }>> {
  try {
    const supabase = await createClient();

    const { data: order, error: orderError } = await supabase
      .from("orders")
      .select("id, status")
      .eq("id", orderId)
      .single();
    if (orderError) throw new Error(orderError.message);
    if (order.status !== "CONFIRMED") throw new Error("Only confirmed orders can generate parcels");

    let deliveryId: string;
    const { data: existingDelivery, error: deliveryLookupError } = await supabase
      .from("deliveries")
      .select("id")
      .eq("order_id", orderId)
      .maybeSingle();
    if (deliveryLookupError) throw new Error(deliveryLookupError.message);

    if (existingDelivery) {
      deliveryId = existingDelivery.id as string;
    } else {
      const { data: created, error: createError } = await supabase
        .from("deliveries")
        .insert({ order_id: orderId })
        .select("id")
        .single();
      if (createError) throw new Error(createError.message);
      deliveryId = created.id as string;
    }

    const { data: existingParcels, error: existingParcelsError } = await supabase
      .from("parcels")
      .select("id")
      .eq("delivery_id", deliveryId);
    if (existingParcelsError) throw new Error(existingParcelsError.message);
    if (existingParcels && existingParcels.length > 0) {
      throw new Error("Parcels have already been generated for this order");
    }

    const { data: orderItems, error: orderItemsError } = await supabase
      .from("order_items")
      .select("id, quantity")
      .eq("order_id", orderId);
    if (orderItemsError) throw new Error(orderItemsError.message);
    if (!orderItems || orderItems.length === 0) throw new Error("Order has no items");

    const { data: parcel, error: parcelError } = await supabase
      .from("parcels")
      .insert({ delivery_id: deliveryId })
      .select("id")
      .single();
    if (parcelError) throw new Error(parcelError.message);

    const { error: parcelItemsError } = await supabase.from("parcel_items").insert(
      orderItems.map((item) => ({
        parcel_id: parcel.id as string,
        order_item_id: item.id as string,
        quantity: item.quantity as number,
      }))
    );
    if (parcelItemsError) throw new Error(parcelItemsError.message);

    const { error: orderStatusError } = await supabase
      .from("orders")
      .update({ status: "DISPATCHED" })
      .eq("id", orderId);
    if (orderStatusError) throw new Error(orderStatusError.message);

    revalidateOrderAndDelivery(orderId, deliveryId);
    return { success: true, data: { deliveryId } };
  } catch (error) {
    return actionError(error, "Failed to generate parcels");
  }
}
