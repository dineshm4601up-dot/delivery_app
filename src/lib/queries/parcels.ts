import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { Parcel, ParcelWithItems } from "@/lib/types/domain";

interface ParcelItemJoinRow {
  id: string;
  parcel_id: string;
  order_item_id: string;
  quantity: number;
  created_at: string;
  order_item: ParcelWithItems["items"][number]["order_item"];
}

export async function getParcelsForDelivery(deliveryId: string): Promise<ParcelWithItems[]> {
  const supabase = await createClient();

  const { data: parcels, error: parcelsError } = await supabase
    .from("parcels")
    .select("*")
    .eq("delivery_id", deliveryId)
    .order("created_at", { ascending: true })
    .returns<Parcel[]>();
  if (parcelsError) throw new Error(parcelsError.message);
  if (!parcels || parcels.length === 0) return [];

  const { data: items, error: itemsError } = await supabase
    .from("parcel_items")
    .select("*, order_item:order_items(*, product:products(id, product_code, product_name, unit))")
    .in(
      "parcel_id",
      parcels.map((p) => p.id)
    )
    .returns<ParcelItemJoinRow[]>();
  if (itemsError) throw new Error(itemsError.message);

  return parcels.map((parcel) => ({
    ...parcel,
    items: (items ?? []).filter((i) => i.parcel_id === parcel.id),
  }));
}

/** Looks up a parcel by its scanned code, scoped to one delivery so a code from another delivery never matches. */
export async function getParcelByCodeForDelivery(deliveryId: string, code: string): Promise<Parcel | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("parcels")
    .select("*")
    .eq("delivery_id", deliveryId)
    .eq("parcel_code", code.trim())
    .maybeSingle<Parcel>();
  if (error) throw new Error(error.message);
  return data ?? null;
}
