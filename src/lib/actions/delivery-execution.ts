"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getParcelByCodeForDelivery } from "@/lib/queries/parcels";
import { uploadCapture, CAPTURE_BUCKETS } from "@/lib/supabase/storage";
import {
  gpsPointSchema,
  submitQuantitiesSchema,
  failDeliverySchema,
  type GpsPoint,
  type SubmitQuantitiesValues,
  type FailDeliveryValues,
} from "@/lib/validations/delivery-execution";
import { actionError, type ActionResult } from "@/lib/actions/types";
import type { Parcel } from "@/lib/types/domain";

function revalidateAgentDelivery(deliveryId: string) {
  revalidatePath(`/agent/deliveries/${deliveryId}`);
  revalidatePath("/agent/route");
  revalidatePath("/admin/deliveries");
  revalidatePath(`/admin/deliveries/${deliveryId}`);
}

async function requireAgent() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Not signed in");
  return { supabase, agentId: user.id };
}

/**
 * Starts (or resumes, if one is already in progress) a delivery attempt:
 * records GPS check-in, snapshots expected quantities from the order, and
 * moves the delivery/order into OUT_FOR_DELIVERY. The DB trigger
 * check_delivery_attempt_agent_route() rejects this if the caller isn't the
 * currently active agent on the delivery's route, in addition to RLS.
 */
export async function startDeliveryAttempt(
  deliveryId: string,
  checkIn?: GpsPoint
): Promise<ActionResult<{ deliveryAttemptId: string }>> {
  if (checkIn) {
    const parsed = gpsPointSchema.safeParse(checkIn);
    if (!parsed.success) return { success: false, error: "Invalid GPS location" };
  }

  try {
    const { supabase, agentId } = await requireAgent();

    const { data: existingAttempt, error: existingError } = await supabase
      .from("delivery_attempts")
      .select("id, result, attempt_number")
      .eq("delivery_id", deliveryId)
      .order("attempt_number", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (existingError) throw new Error(existingError.message);

    if (existingAttempt && existingAttempt.result === null) {
      return { success: true, data: { deliveryAttemptId: existingAttempt.id as string } };
    }

    const { data: delivery, error: deliveryError } = await supabase
      .from("deliveries")
      .select("id, order_id")
      .eq("id", deliveryId)
      .single();
    if (deliveryError) throw new Error(deliveryError.message);

    const { data: orderItems, error: orderItemsError } = await supabase
      .from("order_items")
      .select("id, quantity")
      .eq("order_id", delivery.order_id);
    if (orderItemsError) throw new Error(orderItemsError.message);
    if (!orderItems || orderItems.length === 0) throw new Error("This order has no items to deliver");

    const { data: attempt, error: attemptError } = await supabase
      .from("delivery_attempts")
      .insert({
        delivery_id: deliveryId,
        agent_id: agentId,
        attempt_number: existingAttempt ? (existingAttempt.attempt_number as number) + 1 : 1,
        check_in_at: new Date().toISOString(),
        check_in_latitude: checkIn?.latitude ?? null,
        check_in_longitude: checkIn?.longitude ?? null,
      })
      .select("id")
      .single();
    if (attemptError) throw new Error(attemptError.message);

    const { error: itemsError } = await supabase.from("delivery_attempt_items").insert(
      orderItems.map((item) => ({
        delivery_attempt_id: attempt.id as string,
        order_item_id: item.id as string,
        expected_quantity: item.quantity as number,
        delivered_quantity: item.quantity as number,
      }))
    );
    if (itemsError) throw new Error(itemsError.message);

    const { error: deliveryStatusError } = await supabase
      .from("deliveries")
      .update({ status: "OUT_FOR_DELIVERY" })
      .eq("id", deliveryId);
    if (deliveryStatusError) throw new Error(deliveryStatusError.message);

    const { error: orderStatusError } = await supabase
      .from("orders")
      .update({ status: "OUT_FOR_DELIVERY" })
      .eq("id", delivery.order_id);
    if (orderStatusError) throw new Error(orderStatusError.message);

    revalidateAgentDelivery(deliveryId);
    return { success: true, data: { deliveryAttemptId: attempt.id as string } };
  } catch (error) {
    return actionError(error, "Failed to start delivery");
  }
}

export interface ParcelScanResult {
  parcel: Parcel;
}

/**
 * Verifies a scanned/entered parcel code against THIS delivery only, so a
 * correct-looking code from a different delivery is always rejected -
 * never silently accepted.
 */
export async function verifyParcelScan(
  deliveryId: string,
  scannedCode: string
): Promise<ActionResult<ParcelScanResult>> {
  try {
    const trimmed = scannedCode.trim();
    if (!trimmed) throw new Error("Scan or enter a parcel code");

    const parcel = await getParcelByCodeForDelivery(deliveryId, trimmed);
    if (!parcel) {
      throw new Error("This parcel is not assigned to this delivery.");
    }
    if (parcel.status === "DELIVERED") {
      throw new Error("This parcel has already been delivered.");
    }

    const { supabase } = await requireAgent();
    if (parcel.status === "CREATED" || parcel.status === "PACKED" || parcel.status === "DISPATCHED") {
      const { error } = await supabase.from("parcels").update({ status: "OUT_FOR_DELIVERY" }).eq("id", parcel.id);
      if (error) throw new Error(error.message);
    }

    revalidateAgentDelivery(deliveryId);
    return { success: true, data: { parcel: { ...parcel, status: "OUT_FOR_DELIVERY" } } };
  } catch (error) {
    return actionError(error, "Parcel could not be verified");
  }
}

export async function submitQuantities(deliveryId: string, values: SubmitQuantitiesValues): Promise<ActionResult> {
  const parsed = submitQuantitiesSchema.safeParse(values);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? "Invalid quantities" };
  }
  const v = parsed.data;

  try {
    const { supabase } = await requireAgent();

    for (const item of v.items) {
      const { error } = await supabase
        .from("delivery_attempt_items")
        .update({
          delivered_quantity: item.delivered_quantity,
          variance_reason: item.variance_reason ?? null,
        })
        .eq("delivery_attempt_id", v.delivery_attempt_id)
        .eq("order_item_id", item.order_item_id);
      if (error) throw new Error(error.message);
    }

    revalidateAgentDelivery(deliveryId);
    return { success: true, data: undefined };
  } catch (error) {
    return actionError(error, "Failed to save quantities");
  }
}

export async function uploadProofOfDelivery(deliveryId: string, formData: FormData): Promise<ActionResult> {
  try {
    const { supabase, agentId } = await requireAgent();

    const deliveryAttemptId = formData.get("delivery_attempt_id");
    const notes = formData.get("notes");
    const signature = formData.get("signature");
    const photo = formData.get("photo");

    if (typeof deliveryAttemptId !== "string" || !deliveryAttemptId) {
      throw new Error("Missing delivery attempt");
    }
    if (!(signature instanceof File) || signature.size === 0) {
      throw new Error("Customer signature is required");
    }
    if (!(photo instanceof File) || photo.size === 0) {
      throw new Error("A delivery photo is required");
    }

    const signatureUpload = await uploadCapture(CAPTURE_BUCKETS.signatures, agentId, deliveryAttemptId, signature);
    if ("error" in signatureUpload) throw new Error(`Signature upload failed: ${signatureUpload.error}`);

    const photoUpload = await uploadCapture(CAPTURE_BUCKETS.deliveryPhotos, agentId, deliveryAttemptId, photo);
    if ("error" in photoUpload) throw new Error(`Photo upload failed: ${photoUpload.error}`);

    const { data: existing, error: existingError } = await supabase
      .from("proof_of_delivery")
      .select("id")
      .eq("delivery_attempt_id", deliveryAttemptId)
      .maybeSingle();
    if (existingError) throw new Error(existingError.message);

    const payload = {
      signature_path: signatureUpload.path,
      photo_path: photoUpload.path,
      notes: typeof notes === "string" && notes.trim() ? notes.trim() : null,
    };

    if (existing) {
      const { error } = await supabase.from("proof_of_delivery").update(payload).eq("id", existing.id);
      if (error) throw new Error(error.message);
    } else {
      const { error } = await supabase
        .from("proof_of_delivery")
        .insert({ delivery_attempt_id: deliveryAttemptId, ...payload });
      if (error) throw new Error(error.message);
    }

    revalidateAgentDelivery(deliveryId);
    return { success: true, data: undefined };
  } catch (error) {
    return actionError(error, "Failed to save proof of delivery");
  }
}

/** Never marks a delivery DELIVERED without a captured signature+photo and submitted quantities - see spec's "never mark successful if the critical transaction failed". */
export async function completeDelivery(deliveryId: string, deliveryAttemptId: string): Promise<ActionResult> {
  try {
    const { supabase } = await requireAgent();

    const { data: proof, error: proofError } = await supabase
      .from("proof_of_delivery")
      .select("id, signature_path, photo_path")
      .eq("delivery_attempt_id", deliveryAttemptId)
      .maybeSingle();
    if (proofError) throw new Error(proofError.message);
    if (!proof || !proof.signature_path || !proof.photo_path) {
      throw new Error("Capture the customer signature and a delivery photo before completing.");
    }

    const { data: items, error: itemsError } = await supabase
      .from("delivery_attempt_items")
      .select("expected_quantity, delivered_quantity")
      .eq("delivery_attempt_id", deliveryAttemptId);
    if (itemsError) throw new Error(itemsError.message);
    if (!items || items.length === 0) throw new Error("No quantities recorded for this delivery.");

    const isFullyDelivered = items.every((i) => Number(i.delivered_quantity) === Number(i.expected_quantity));
    const hasAnyDelivered = items.some((i) => Number(i.delivered_quantity) > 0);
    const result = isFullyDelivered ? "DELIVERED" : hasAnyDelivered ? "PARTIALLY_DELIVERED" : "FAILED";

    const { error: attemptError } = await supabase
      .from("delivery_attempts")
      .update({ result, completed_at: new Date().toISOString() })
      .eq("id", deliveryAttemptId);
    if (attemptError) throw new Error(attemptError.message);

    const { error: deliveryError } = await supabase.from("deliveries").update({ status: result }).eq("id", deliveryId);
    if (deliveryError) throw new Error(deliveryError.message);

    const { data: delivery, error: deliveryLookupError } = await supabase
      .from("deliveries")
      .select("order_id")
      .eq("id", deliveryId)
      .single();
    if (deliveryLookupError) throw new Error(deliveryLookupError.message);

    const { error: orderError } = await supabase
      .from("orders")
      .update({ status: result })
      .eq("id", delivery.order_id);
    if (orderError) throw new Error(orderError.message);

    const { error: parcelError } = await supabase
      .from("parcels")
      .update({ status: "DELIVERED", delivered_at: new Date().toISOString() })
      .eq("delivery_id", deliveryId);
    if (parcelError) throw new Error(parcelError.message);

    revalidateAgentDelivery(deliveryId);
    return { success: true, data: undefined };
  } catch (error) {
    return actionError(error, "Failed to complete delivery");
  }
}

export async function failDelivery(
  deliveryId: string,
  deliveryAttemptId: string,
  values: FailDeliveryValues
): Promise<ActionResult> {
  const parsed = failDeliverySchema.safeParse(values);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? "Select a reason" };
  }
  const v = parsed.data;

  try {
    const { supabase } = await requireAgent();

    const { error: attemptError } = await supabase
      .from("delivery_attempts")
      .update({
        result: "FAILED",
        completed_at: new Date().toISOString(),
        failure_reason: v.failure_reason,
        failure_note: v.failure_note || null,
      })
      .eq("id", deliveryAttemptId);
    if (attemptError) throw new Error(attemptError.message);

    const { error: deliveryError } = await supabase.from("deliveries").update({ status: "FAILED" }).eq("id", deliveryId);
    if (deliveryError) throw new Error(deliveryError.message);

    const { data: delivery, error: deliveryLookupError } = await supabase
      .from("deliveries")
      .select("order_id")
      .eq("id", deliveryId)
      .single();
    if (deliveryLookupError) throw new Error(deliveryLookupError.message);

    const { error: orderError } = await supabase.from("orders").update({ status: "FAILED" }).eq("id", delivery.order_id);
    if (orderError) throw new Error(orderError.message);

    const { error: parcelError } = await supabase
      .from("parcels")
      .update({ status: "FAILED" })
      .eq("delivery_id", deliveryId)
      .neq("status", "DELIVERED");
    if (parcelError) throw new Error(parcelError.message);

    revalidateAgentDelivery(deliveryId);
    return { success: true, data: undefined };
  } catch (error) {
    return actionError(error, "Failed to record failed delivery");
  }
}

export async function checkOutDelivery(
  deliveryId: string,
  deliveryAttemptId: string,
  checkOut: GpsPoint
): Promise<ActionResult> {
  const parsed = gpsPointSchema.safeParse(checkOut);
  if (!parsed.success) return { success: false, error: "Invalid GPS location" };
  const v = parsed.data;

  try {
    const { supabase } = await requireAgent();

    const { error } = await supabase
      .from("delivery_attempts")
      .update({
        check_out_at: new Date().toISOString(),
        check_out_latitude: v.latitude,
        check_out_longitude: v.longitude,
      })
      .eq("id", deliveryAttemptId);
    if (error) throw new Error(error.message);

    revalidateAgentDelivery(deliveryId);
    return { success: true, data: undefined };
  } catch (error) {
    return actionError(error, "Failed to record check-out location");
  }
}
