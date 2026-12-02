"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Plus, Trash2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { FormField } from "@/components/shared/FormField";
import { orderFormSchema, type OrderFormValues } from "@/lib/validations/order";
import { createOrder, updateOrder } from "@/lib/actions/orders";
import { formatCurrency } from "@/lib/utils";
import type { OrderDetail } from "@/lib/types/domain";

export function OrderForm({
  order,
  customers,
  products,
}: {
  order?: OrderDetail;
  customers: { id: string; customer_code: string; customer_name: string }[];
  products: { id: string; product_code: string; product_name: string; unit: string }[];
}) {
  const router = useRouter();
  const isEdit = Boolean(order);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    control,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<OrderFormValues>({
    resolver: zodResolver(orderFormSchema),
    defaultValues: {
      customer_id: order?.customer.id ?? "",
      remarks: order?.remarks ?? "",
      items: order?.items.map((i) => ({ product_id: i.product.id, quantity: i.quantity, unit_price: i.unit_price })) ?? [
        { product_id: "", quantity: 1, unit_price: 0 },
      ],
    },
  });

  const { fields, append, remove } = useFieldArray({ control, name: "items" });
  const customerId = watch("customer_id");
  const items = watch("items");
  const total = items.reduce((sum, item) => sum + (Number(item.quantity) || 0) * (Number(item.unit_price) || 0), 0);

  const onSubmit = async (values: OrderFormValues) => {
    setIsSubmitting(true);

    if (isEdit) {
      const result = await updateOrder(order!.id, values);
      setIsSubmitting(false);
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      toast.success("Order updated");
      router.push(`/admin/orders/${order!.id}`);
      router.refresh();
      return;
    }

    const result = await createOrder(values);
    setIsSubmitting(false);
    if (!result.success) {
      toast.error(result.error);
      return;
    }
    toast.success("Order created");
    router.push(`/admin/orders/${result.data.id}`);
    router.refresh();
  };

  return (
    <Card>
      <CardContent className="pt-6">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6" noValidate>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField label="Customer" htmlFor="customer_id" error={errors.customer_id?.message} required>
              <Select value={customerId} onValueChange={(v) => setValue("customer_id", v)}>
                <SelectTrigger id="customer_id" className="w-full">
                  <SelectValue placeholder="Select a customer" />
                </SelectTrigger>
                <SelectContent>
                  {customers.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.customer_name} ({c.customer_code})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormField>
            <FormField label="Remarks" htmlFor="remarks" error={errors.remarks?.message}>
              <Textarea id="remarks" rows={1} {...register("remarks")} />
            </FormField>
          </div>

          <div className="space-y-3 border-t pt-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-medium text-foreground">Products</h3>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => append({ product_id: "", quantity: 1, unit_price: 0 })}
              >
                <Plus className="size-4" />
                Add Product
              </Button>
            </div>
            {errors.items?.message ? <p className="text-xs text-destructive">{errors.items.message}</p> : null}

            <div className="space-y-3">
              {fields.map((field, index) => {
                const productId = items[index]?.product_id;
                return (
                  <div
                    key={field.id}
                    className="grid grid-cols-1 gap-2 rounded-lg border p-3 sm:grid-cols-[1fr_100px_120px_auto] sm:items-end"
                  >
                    <FormField
                      label="Product"
                      htmlFor={`items.${index}.product_id`}
                      error={errors.items?.[index]?.product_id?.message}
                    >
                      <Select value={productId} onValueChange={(v) => setValue(`items.${index}.product_id`, v)}>
                        <SelectTrigger id={`items.${index}.product_id`} className="w-full">
                          <SelectValue placeholder="Select a product" />
                        </SelectTrigger>
                        <SelectContent>
                          {products.map((p) => (
                            <SelectItem key={p.id} value={p.id}>
                              {p.product_name} ({p.unit})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </FormField>
                    <FormField
                      label="Quantity"
                      htmlFor={`items.${index}.quantity`}
                      error={errors.items?.[index]?.quantity?.message}
                    >
                      <Input
                        id={`items.${index}.quantity`}
                        type="number"
                        step="0.01"
                        {...register(`items.${index}.quantity`)}
                      />
                    </FormField>
                    <FormField
                      label="Unit Price"
                      htmlFor={`items.${index}.unit_price`}
                      error={errors.items?.[index]?.unit_price?.message}
                    >
                      <Input
                        id={`items.${index}.unit_price`}
                        type="number"
                        step="0.01"
                        {...register(`items.${index}.unit_price`)}
                      />
                    </FormField>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      disabled={fields.length === 1}
                      onClick={() => remove(index)}
                      aria-label="Remove product"
                    >
                      <Trash2 className="size-4 text-destructive" />
                    </Button>
                  </div>
                );
              })}
            </div>

            <div className="flex justify-end border-t pt-3 text-sm">
              <span className="font-medium">Total: {formatCurrency(total)}</span>
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t pt-4">
            <Button type="button" variant="outline" onClick={() => router.back()} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Saving..." : isEdit ? "Save changes" : "Create order"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
