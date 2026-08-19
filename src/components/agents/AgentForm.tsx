"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { FormField } from "@/components/shared/FormField";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  createAgentFormSchema,
  editAgentFormSchema,
  type CreateAgentFormValues,
  type EditAgentFormValues,
} from "@/lib/validations/agent";
import { createAgent, updateAgent } from "@/lib/actions/agents";
import type { Profile } from "@/lib/types/domain";

export function CreateAgentForm() {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [created, setCreated] = useState<{ id: string; email: string; temporaryPassword: string } | null>(
    null
  );
  const [copied, setCopied] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<CreateAgentFormValues>({
    resolver: zodResolver(createAgentFormSchema),
    defaultValues: { full_name: "", email: "", phone: "", employee_code: "", status: "ACTIVE" },
  });

  const status = watch("status");

  const onSubmit = async (values: CreateAgentFormValues) => {
    setIsSubmitting(true);
    const result = await createAgent(values);
    setIsSubmitting(false);

    if (!result.success) {
      toast.error(result.error);
      return;
    }

    setCreated(result.data);
  };

  return (
    <>
      <Card>
        <CardContent className="pt-6">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6" noValidate>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField label="Agent Name" htmlFor="full_name" error={errors.full_name?.message} required>
                <Input id="full_name" {...register("full_name")} />
              </FormField>
              <FormField label="Email" htmlFor="email" error={errors.email?.message} required>
                <Input id="email" type="email" {...register("email")} />
              </FormField>
              <FormField label="Phone" htmlFor="phone" error={errors.phone?.message}>
                <Input id="phone" {...register("phone")} />
              </FormField>
              <FormField
                label="Employee Code"
                htmlFor="employee_code"
                error={errors.employee_code?.message}
                required
              >
                <Input id="employee_code" {...register("employee_code")} />
              </FormField>
              <FormField label="Status" htmlFor="status" required>
                <Select
                  value={status}
                  onValueChange={(v) => setValue("status", v as CreateAgentFormValues["status"])}
                >
                  <SelectTrigger id="status" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ACTIVE">Active</SelectItem>
                    <SelectItem value="INACTIVE">Inactive</SelectItem>
                  </SelectContent>
                </Select>
              </FormField>
            </div>

            <div className="flex justify-end gap-2 border-t pt-4">
              <Button type="button" variant="outline" onClick={() => router.back()} disabled={isSubmitting}>
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? "Creating..." : "Create agent"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Dialog
        open={Boolean(created)}
        onOpenChange={(open) => {
          if (!open && created) {
            router.push(`/admin/agents/${created.id}`);
            router.refresh();
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Agent account created</DialogTitle>
            <DialogDescription>
              Share this temporary password with the agent securely. It will not be shown again - they
              should sign in and use &quot;Forgot your password?&quot; to set their own.
            </DialogDescription>
          </DialogHeader>
          {created ? (
            <div className="space-y-3">
              <div className="rounded-md border bg-muted/50 p-3 text-sm">
                <p className="text-muted-foreground">Email</p>
                <p className="font-mono">{created.email}</p>
              </div>
              <div className="rounded-md border bg-muted/50 p-3 text-sm">
                <p className="text-muted-foreground">Temporary password</p>
                <p className="font-mono">{created.temporaryPassword}</p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={async () => {
                  await navigator.clipboard.writeText(created.temporaryPassword);
                  setCopied(true);
                }}
              >
                {copied ? "Copied" : "Copy password"}
              </Button>
            </div>
          ) : null}
          <DialogFooter>
            <Button
              type="button"
              onClick={() => {
                router.push(`/admin/agents/${created!.id}`);
                router.refresh();
              }}
            >
              Done
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

export function EditAgentForm({ agent }: { agent: Profile }) {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<EditAgentFormValues>({
    resolver: zodResolver(editAgentFormSchema),
    defaultValues: {
      full_name: agent.full_name,
      phone: agent.phone ?? "",
      employee_code: agent.employee_code ?? "",
      status: agent.status,
    },
  });

  const status = watch("status");

  const onSubmit = async (values: EditAgentFormValues) => {
    setIsSubmitting(true);
    const result = await updateAgent(agent.id, values);
    setIsSubmitting(false);

    if (!result.success) {
      toast.error(result.error);
      return;
    }

    toast.success("Agent updated");
    router.push(`/admin/agents/${agent.id}`);
    router.refresh();
  };

  return (
    <Card>
      <CardContent className="pt-6">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6" noValidate>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField label="Agent Name" htmlFor="full_name" error={errors.full_name?.message} required>
              <Input id="full_name" {...register("full_name")} />
            </FormField>
            <FormField label="Phone" htmlFor="phone" error={errors.phone?.message}>
              <Input id="phone" {...register("phone")} />
            </FormField>
            <FormField
              label="Employee Code"
              htmlFor="employee_code"
              error={errors.employee_code?.message}
              required
            >
              <Input id="employee_code" {...register("employee_code")} />
            </FormField>
            <FormField label="Status" htmlFor="status" required>
              <Select value={status} onValueChange={(v) => setValue("status", v as EditAgentFormValues["status"])}>
                <SelectTrigger id="status" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ACTIVE">Active</SelectItem>
                  <SelectItem value="INACTIVE">Inactive</SelectItem>
                </SelectContent>
              </Select>
            </FormField>
          </div>

          <div className="flex justify-end gap-2 border-t pt-4">
            <Button type="button" variant="outline" onClick={() => router.back()} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Saving..." : "Save changes"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
