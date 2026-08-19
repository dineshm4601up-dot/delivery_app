"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { FormField } from "@/components/shared/FormField";
import { routeFormSchema, type RouteFormValues } from "@/lib/validations/route";
import { createRoute, updateRoute } from "@/lib/actions/routes";
import type { Route } from "@/lib/types/domain";

export function RouteForm({ route }: { route?: Route }) {
  const router = useRouter();
  const isEdit = Boolean(route);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<RouteFormValues>({
    resolver: zodResolver(routeFormSchema),
    defaultValues: {
      route_name: route?.route_name ?? "",
      description: route?.description ?? "",
      status: route?.status ?? "ACTIVE",
    },
  });

  const status = watch("status");

  const onSubmit = async (values: RouteFormValues) => {
    setIsSubmitting(true);

    if (isEdit) {
      const result = await updateRoute(route!.id, values);
      setIsSubmitting(false);
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      toast.success("Route updated");
      router.push(`/admin/routes/${route!.id}`);
      router.refresh();
      return;
    }

    const result = await createRoute(values);
    setIsSubmitting(false);
    if (!result.success) {
      toast.error(result.error);
      return;
    }
    toast.success("Route created");
    router.push(`/admin/routes/${result.data.id}`);
    router.refresh();
  };

  return (
    <Card>
      <CardContent className="pt-6">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6" noValidate>
          <div className="grid grid-cols-1 gap-4">
            <FormField label="Route Name" htmlFor="route_name" error={errors.route_name?.message} required>
              <Input id="route_name" {...register("route_name")} />
            </FormField>
            <FormField label="Description" htmlFor="description" error={errors.description?.message}>
              <Textarea id="description" rows={3} {...register("description")} />
            </FormField>
            <FormField label="Status" htmlFor="status" required className="max-w-xs">
              <Select value={status} onValueChange={(v) => setValue("status", v as RouteFormValues["status"])}>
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
              {isSubmitting ? "Saving..." : isEdit ? "Save changes" : "Create route"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
