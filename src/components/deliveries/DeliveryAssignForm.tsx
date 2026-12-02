"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { FormField } from "@/components/shared/FormField";
import { assignDeliverySchema, type AssignDeliveryValues } from "@/lib/validations/delivery";
import { assignDeliveryRoute } from "@/lib/actions/deliveries";
import type { Delivery, Route } from "@/lib/types/domain";

export function DeliveryAssignForm({
  delivery,
  routes,
}: {
  delivery: Delivery;
  routes: Pick<Route, "id" | "route_name">[];
}) {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<AssignDeliveryValues>({
    resolver: zodResolver(assignDeliverySchema),
    defaultValues: {
      route_id: delivery.route_id ?? "",
      scheduled_date: delivery.scheduled_date,
      priority: delivery.priority,
      sequence_number: delivery.sequence_number ?? undefined,
      instructions: delivery.instructions ?? "",
    },
  });

  const routeId = watch("route_id");
  const priority = watch("priority");

  const onSubmit = async (values: AssignDeliveryValues) => {
    setIsSubmitting(true);
    const result = await assignDeliveryRoute(delivery.id, values);
    setIsSubmitting(false);

    if (!result.success) {
      toast.error(result.error);
      return;
    }
    toast.success("Delivery assigned");
    router.refresh();
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm font-medium">Assignment</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField label="Route" htmlFor="route_id" error={errors.route_id?.message} required>
              <Select value={routeId} onValueChange={(v) => setValue("route_id", v)}>
                <SelectTrigger id="route_id" className="w-full">
                  <SelectValue placeholder="Select a route" />
                </SelectTrigger>
                <SelectContent>
                  {routes.map((r) => (
                    <SelectItem key={r.id} value={r.id}>
                      {r.route_name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormField>
            <FormField label="Scheduled Date" htmlFor="scheduled_date" error={errors.scheduled_date?.message} required>
              <Input id="scheduled_date" type="date" {...register("scheduled_date")} />
            </FormField>
            <FormField label="Priority" htmlFor="priority" error={errors.priority?.message} required>
              <Select value={priority} onValueChange={(v) => setValue("priority", v as AssignDeliveryValues["priority"])}>
                <SelectTrigger id="priority" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="LOW">Low</SelectItem>
                  <SelectItem value="MEDIUM">Medium</SelectItem>
                  <SelectItem value="HIGH">High</SelectItem>
                </SelectContent>
              </Select>
            </FormField>
            <FormField label="Sequence" htmlFor="sequence_number" error={errors.sequence_number?.message}>
              <Input id="sequence_number" type="number" min={1} {...register("sequence_number")} />
            </FormField>
          </div>
          <FormField label="Delivery Instructions" htmlFor="instructions" error={errors.instructions?.message}>
            <Textarea id="instructions" rows={2} {...register("instructions")} />
          </FormField>
          <div className="flex justify-end border-t pt-4">
            <Button type="submit" size="sm" disabled={isSubmitting}>
              {isSubmitting ? "Saving..." : "Save assignment"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
