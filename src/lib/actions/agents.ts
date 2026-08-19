"use server";

import { randomBytes } from "crypto";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  createAgentFormSchema,
  editAgentFormSchema,
  type CreateAgentFormValues,
  type EditAgentFormValues,
} from "@/lib/validations/agent";
import { actionError, type ActionResult } from "@/lib/actions/types";
import type { ActiveStatusValue } from "@/lib/constants";

function generateTempPassword(): string {
  return `${randomBytes(9).toString("base64url")}!A1`;
}

export async function createAgent(
  values: CreateAgentFormValues
): Promise<ActionResult<{ id: string; email: string; temporaryPassword: string }>> {
  const parsed = createAgentFormSchema.safeParse(values);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? "Invalid agent data" };
  }
  const v = parsed.data;

  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) throw new Error("Not authenticated");

    const { data: caller } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();
    if (caller?.role !== "ADMIN") throw new Error("Only admins can create agents");

    const temporaryPassword = generateTempPassword();
    const admin = createAdminClient();

    const { data: created, error: createError } = await admin.auth.admin.createUser({
      email: v.email,
      password: temporaryPassword,
      email_confirm: true,
      user_metadata: { full_name: v.full_name, role: "AGENT" },
    });

    if (createError) throw new Error(createError.message);
    const newUserId = created.user?.id;
    if (!newUserId) throw new Error("Auth user was not created");

    // handle_new_user (DB trigger) already inserted the profiles row; fill
    // in the remaining agent fields as the admin's own session, so this
    // still goes through normal RLS rather than the service-role client.
    const { error: profileError } = await supabase
      .from("profiles")
      .update({
        phone: v.phone || null,
        employee_code: v.employee_code,
        status: v.status,
      })
      .eq("id", newUserId);

    if (profileError) throw new Error(profileError.message);

    revalidatePath("/admin/agents");
    revalidatePath("/admin/dashboard");
    return { success: true, data: { id: newUserId, email: v.email, temporaryPassword } };
  } catch (error) {
    return actionError(error, "Failed to create agent");
  }
}

export async function updateAgent(id: string, values: EditAgentFormValues): Promise<ActionResult> {
  const parsed = editAgentFormSchema.safeParse(values);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? "Invalid agent data" };
  }
  const v = parsed.data;

  try {
    const supabase = await createClient();
    const { error } = await supabase
      .from("profiles")
      .update({
        full_name: v.full_name,
        phone: v.phone || null,
        employee_code: v.employee_code,
        status: v.status,
      })
      .eq("id", id)
      .eq("role", "AGENT");

    if (error) throw new Error(error.message);

    revalidatePath("/admin/agents");
    revalidatePath(`/admin/agents/${id}`);
    return { success: true, data: undefined };
  } catch (error) {
    return actionError(error, "Failed to update agent");
  }
}

export async function setAgentStatus(id: string, status: ActiveStatusValue): Promise<ActionResult> {
  try {
    const supabase = await createClient();
    const { error } = await supabase.from("profiles").update({ status }).eq("id", id).eq("role", "AGENT");
    if (error) throw new Error(error.message);

    revalidatePath("/admin/agents");
    revalidatePath(`/admin/agents/${id}`);
    revalidatePath("/admin/dashboard");
    return { success: true, data: undefined };
  } catch (error) {
    return actionError(error, "Failed to update agent status");
  }
}
