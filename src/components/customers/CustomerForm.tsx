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
import { customerFormSchema, type CustomerFormValues } from "@/lib/validations/customer";
import { createCustomer, updateCustomer } from "@/lib/actions/customers";
import type { CustomerWithAddress } from "@/lib/types/domain";

export function CustomerForm({ customer }: { customer?: CustomerWithAddress }) {
  const router = useRouter();
  const isEdit = Boolean(customer);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<CustomerFormValues>({
    resolver: zodResolver(customerFormSchema),
    defaultValues: {
      customer_code: customer?.customer_code ?? "",
      customer_name: customer?.customer_name ?? "",
      phone: customer?.phone ?? "",
      address_line: customer?.primary_address?.address_line ?? "",
      area: customer?.primary_address?.area ?? "",
      city: customer?.primary_address?.city ?? "",
      latitude: customer?.primary_address?.latitude ?? undefined,
      longitude: customer?.primary_address?.longitude ?? undefined,
      credit_limit: customer?.credit_limit ?? 0,
      opening_balance: customer?.opening_balance ?? 0,
      status: customer?.status ?? "ACTIVE",
    },
  });

  const status = watch("status");

  const onSubmit = async (values: CustomerFormValues) => {
    setIsSubmitting(true);
    const result = isEdit
      ? await updateCustomer(customer!.id, values)
      : await createCustomer(values);
    setIsSubmitting(false);

    if (!result.success) {
      toast.error(result.error);
      return;
    }

    toast.success(isEdit ? "Customer updated" : "Customer created");
    router.push(isEdit ? `/admin/customers/${customer!.id}` : "/admin/customers");
    router.refresh();
  };

  return (
    <Card>
      <CardContent className="pt-6">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6" noValidate>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField label="Customer Code" htmlFor="customer_code" error={errors.customer_code?.message} required>
              <Input id="customer_code" {...register("customer_code")} />
            </FormField>
            <FormField label="Customer Name" htmlFor="customer_name" error={errors.customer_name?.message} required>
              <Input id="customer_name" {...register("customer_name")} />
            </FormField>
            <FormField label="Phone" htmlFor="phone" error={errors.phone?.message}>
              <Input id="phone" {...register("phone")} />
            </FormField>
            <FormField label="Status" htmlFor="status" required>
              <Select value={status} onValueChange={(v) => setValue("status", v as CustomerFormValues["status"])}>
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

          <div className="space-y-4 border-t pt-4">
            <h3 className="text-sm font-medium text-foreground">Address</h3>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField
                label="Address"
                htmlFor="address_line"
                error={errors.address_line?.message}
                required
                className="sm:col-span-2"
              >
                <Input id="address_line" {...register("address_line")} />
              </FormField>
              <FormField label="Area" htmlFor="area" error={errors.area?.message}>
                <Input id="area" {...register("area")} />
              </FormField>
              <FormField label="City" htmlFor="city" error={errors.city?.message}>
                <Input id="city" {...register("city")} />
              </FormField>
              <FormField label="Latitude" htmlFor="latitude" error={errors.latitude?.message}>
                <Input id="latitude" type="number" step="any" {...register("latitude", { valueAsNumber: true })} />
              </FormField>
              <FormField label="Longitude" htmlFor="longitude" error={errors.longitude?.message}>
                <Input id="longitude" type="number" step="any" {...register("longitude", { valueAsNumber: true })} />
              </FormField>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 border-t pt-4 sm:grid-cols-2">
            <FormField label="Credit Limit" htmlFor="credit_limit" error={errors.credit_limit?.message} required>
              <Input id="credit_limit" type="number" step="0.01" {...register("credit_limit")} />
            </FormField>
            <FormField label="Opening Balance" htmlFor="opening_balance" error={errors.opening_balance?.message}>
              <Input id="opening_balance" type="number" step="0.01" {...register("opening_balance")} />
            </FormField>
          </div>

          <div className="flex justify-end gap-2 border-t pt-4">
            <Button type="button" variant="outline" onClick={() => router.back()} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Saving..." : isEdit ? "Save changes" : "Create customer"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
