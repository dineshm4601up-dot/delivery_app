"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { customerFormSchema, type CustomerFormValues } from "@/lib/validations/customer";
import { actionError, type ActionResult } from "@/lib/actions/types";
import type { ActiveStatusValue } from "@/lib/constants";

export async function createCustomer(values: CustomerFormValues): Promise<ActionResult<{ id: string }>> {
  const parsed = customerFormSchema.safeParse(values);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? "Invalid customer data" };
  }
  const v = parsed.data;

  try {
    const supabase = await createClient();

    const { data: customer, error: customerError } = await supabase
      .from("customers")
      .insert({
        customer_code: v.customer_code,
        customer_name: v.customer_name,
        phone: v.phone || null,
        credit_limit: v.credit_limit,
        opening_balance: v.opening_balance,
        status: v.status,
      })
      .select("id")
      .single();

    if (customerError) throw new Error(customerError.message);

    const { error: addressError } = await supabase.from("customer_addresses").insert({
      customer_id: customer.id,
      address_line: v.address_line,
      area: v.area || null,
      city: v.city || null,
      latitude: v.latitude === undefined || Number.isNaN(v.latitude) ? null : v.latitude,
      longitude: v.longitude === undefined || Number.isNaN(v.longitude) ? null : v.longitude,
      is_primary: true,
    });

    if (addressError) throw new Error(addressError.message);

    revalidatePath("/admin/customers");
    revalidatePath("/admin/dashboard");
    return { success: true, data: { id: customer.id as string } };
  } catch (error) {
    return actionError(error, "Failed to create customer");
  }
}

export async function updateCustomer(id: string, values: CustomerFormValues): Promise<ActionResult> {
  const parsed = customerFormSchema.safeParse(values);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? "Invalid customer data" };
  }
  const v = parsed.data;

  try {
    const supabase = await createClient();

    const { error: customerError } = await supabase
      .from("customers")
      .update({
        customer_code: v.customer_code,
        customer_name: v.customer_name,
        phone: v.phone || null,
        credit_limit: v.credit_limit,
        opening_balance: v.opening_balance,
        status: v.status,
      })
      .eq("id", id);

    if (customerError) throw new Error(customerError.message);

    const { data: existingAddress, error: findError } = await supabase
      .from("customer_addresses")
      .select("id")
      .eq("customer_id", id)
      .eq("is_primary", true)
      .maybeSingle();

    if (findError) throw new Error(findError.message);

    const addressPayload = {
      address_line: v.address_line,
      area: v.area || null,
      city: v.city || null,
      latitude: v.latitude === undefined || Number.isNaN(v.latitude) ? null : v.latitude,
      longitude: v.longitude === undefined || Number.isNaN(v.longitude) ? null : v.longitude,
    };

    if (existingAddress) {
      const { error } = await supabase
        .from("customer_addresses")
        .update(addressPayload)
        .eq("id", existingAddress.id);
      if (error) throw new Error(error.message);
    } else {
      const { error } = await supabase
        .from("customer_addresses")
        .insert({ ...addressPayload, customer_id: id, is_primary: true });
      if (error) throw new Error(error.message);
    }

    revalidatePath("/admin/customers");
    revalidatePath(`/admin/customers/${id}`);
    return { success: true, data: undefined };
  } catch (error) {
    return actionError(error, "Failed to update customer");
  }
}

export async function setCustomerStatus(id: string, status: ActiveStatusValue): Promise<ActionResult> {
  try {
    const supabase = await createClient();
    const { error } = await supabase.from("customers").update({ status }).eq("id", id);
    if (error) throw new Error(error.message);

    revalidatePath("/admin/customers");
    revalidatePath(`/admin/customers/${id}`);
    revalidatePath("/admin/dashboard");
    return { success: true, data: undefined };
  } catch (error) {
    return actionError(error, "Failed to update customer status");
  }
}
