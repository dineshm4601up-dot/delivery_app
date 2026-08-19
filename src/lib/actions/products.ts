"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import {
  productFormSchema,
  categoryFormSchema,
  type ProductFormValues,
  type CategoryFormValues,
} from "@/lib/validations/product";
import { actionError, type ActionResult } from "@/lib/actions/types";
import type { ActiveStatusValue } from "@/lib/constants";

export async function createProduct(values: ProductFormValues): Promise<ActionResult<{ id: string }>> {
  const parsed = productFormSchema.safeParse(values);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? "Invalid product data" };
  }
  const v = parsed.data;

  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("products")
      .insert({
        product_code: v.product_code,
        product_name: v.product_name,
        category_id: v.category_id,
        unit: v.unit,
        barcode: v.barcode || null,
        qr_code: v.qr_code || null,
        status: v.status,
      })
      .select("id")
      .single();

    if (error) throw new Error(error.message);

    revalidatePath("/admin/products");
    return { success: true, data: { id: data.id as string } };
  } catch (error) {
    return actionError(error, "Failed to create product");
  }
}

export async function updateProduct(id: string, values: ProductFormValues): Promise<ActionResult> {
  const parsed = productFormSchema.safeParse(values);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? "Invalid product data" };
  }
  const v = parsed.data;

  try {
    const supabase = await createClient();
    const { error } = await supabase
      .from("products")
      .update({
        product_code: v.product_code,
        product_name: v.product_name,
        category_id: v.category_id,
        unit: v.unit,
        barcode: v.barcode || null,
        qr_code: v.qr_code || null,
        status: v.status,
      })
      .eq("id", id);

    if (error) throw new Error(error.message);

    revalidatePath("/admin/products");
    revalidatePath(`/admin/products/${id}`);
    return { success: true, data: undefined };
  } catch (error) {
    return actionError(error, "Failed to update product");
  }
}

export async function setProductStatus(id: string, status: ActiveStatusValue): Promise<ActionResult> {
  try {
    const supabase = await createClient();
    const { error } = await supabase.from("products").update({ status }).eq("id", id);
    if (error) throw new Error(error.message);

    revalidatePath("/admin/products");
    revalidatePath(`/admin/products/${id}`);
    return { success: true, data: undefined };
  } catch (error) {
    return actionError(error, "Failed to update product status");
  }
}

export async function createCategory(values: CategoryFormValues): Promise<ActionResult<{ id: string }>> {
  const parsed = categoryFormSchema.safeParse(values);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? "Invalid category name" };
  }

  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("product_categories")
      .insert({ name: parsed.data.name })
      .select("id")
      .single();

    if (error) throw new Error(error.message);

    revalidatePath("/admin/products");
    return { success: true, data: { id: data.id as string } };
  } catch (error) {
    return actionError(error, "Failed to create category");
  }
}
