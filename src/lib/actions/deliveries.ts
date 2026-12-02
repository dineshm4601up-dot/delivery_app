"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { assignDeliverySchema, type AssignDeliveryValues } from "@/lib/validations/delivery";
import { actionError, type ActionResult } from "@/lib/actions/types";

function revalidateDelivery(id: string, orderId?: string) {
  revalidatePath("/admin/deliveries");
  revalidatePath(`/admin/deliveries/${id}`);
  revalidatePath("/admin/dashboard");
  if (orderId) revalidatePath(`/admin/orders/${orderId}`);
}

export async function assignDeliveryRoute(deliveryId: string, values: AssignDeliveryValues): Promise<ActionResult> {
  const parsed = assignDeliverySchema.safeParse(values);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? "Invalid delivery assignment" };
  }
  const v = parsed.data;

  try {
    const supabase = await createClient();

    const { data: delivery, error: deliveryError } = await supabase
      .from("deliveries")
      .select("id, order_id, status")
      .eq("id", deliveryId)
      .single();
    if (deliveryError) throw new Error(deliveryError.message);

    const nextStatus = delivery.status === "PENDING" ? "ASSIGNED" : delivery.status;

    const { error } = await supabase
      .from("deliveries")
      .update({
        route_id: v.route_id,
        scheduled_date: v.scheduled_date,
        priority: v.priority,
        sequence_number: v.sequence_number ?? null,
        instructions: v.instructions || null,
        status: nextStatus,
      })
      .eq("id", deliveryId);
    if (error) throw new Error(error.message);

    revalidateDelivery(deliveryId, delivery.order_id as string);
    return { success: true, data: undefined };
  } catch (error) {
    return actionError(error, "Failed to assign delivery");
  }
}
