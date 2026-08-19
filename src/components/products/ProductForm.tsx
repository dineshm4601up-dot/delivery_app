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
import { CategoryQuickAdd } from "@/components/products/CategoryQuickAdd";
import { productFormSchema, type ProductFormValues } from "@/lib/validations/product";
import { createProduct, updateProduct } from "@/lib/actions/products";
import type { ProductCategory, ProductWithCategory } from "@/lib/types/domain";

export function ProductForm({
  product,
  categories: initialCategories,
}: {
  product?: ProductWithCategory;
  categories: ProductCategory[];
}) {
  const router = useRouter();
  const isEdit = Boolean(product);
  const [categories, setCategories] = useState(initialCategories);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<ProductFormValues>({
    resolver: zodResolver(productFormSchema),
    defaultValues: {
      product_code: product?.product_code ?? "",
      product_name: product?.product_name ?? "",
      category_id: product?.category?.id ?? null,
      unit: product?.unit ?? "",
      barcode: product?.barcode ?? "",
      qr_code: product?.qr_code ?? "",
      status: product?.status ?? "ACTIVE",
    },
  });

  const status = watch("status");
  const categoryId = watch("category_id");

  const onSubmit = async (values: ProductFormValues) => {
    setIsSubmitting(true);
    const result = isEdit ? await updateProduct(product!.id, values) : await createProduct(values);
    setIsSubmitting(false);

    if (!result.success) {
      toast.error(result.error);
      return;
    }

    toast.success(isEdit ? "Product updated" : "Product created");
    router.push(isEdit ? `/admin/products/${product!.id}` : "/admin/products");
    router.refresh();
  };

  return (
    <Card>
      <CardContent className="pt-6">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6" noValidate>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField label="Product Code" htmlFor="product_code" error={errors.product_code?.message} required>
              <Input id="product_code" {...register("product_code")} />
            </FormField>
            <FormField label="Product Name" htmlFor="product_name" error={errors.product_name?.message} required>
              <Input id="product_name" {...register("product_name")} />
            </FormField>

            <FormField label="Category" htmlFor="category_id">
              <div className="flex items-center gap-2">
                <Select
                  value={categoryId ?? "NONE"}
                  onValueChange={(v) => setValue("category_id", v === "NONE" ? null : v)}
                >
                  <SelectTrigger id="category_id" className="w-full">
                    <SelectValue placeholder="No category" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="NONE">No category</SelectItem>
                    {categories.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        {c.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <CategoryQuickAdd
                  onCreated={(c) => {
                    setCategories((prev) => [...prev, c].sort((a, b) => a.name.localeCompare(b.name)));
                    setValue("category_id", c.id);
                  }}
                />
              </div>
            </FormField>

            <FormField label="Unit" htmlFor="unit" error={errors.unit?.message} required>
              <Input id="unit" placeholder="e.g. PCS, KG, BOX" {...register("unit")} />
            </FormField>

            <FormField label="Barcode" htmlFor="barcode" error={errors.barcode?.message}>
              <Input id="barcode" {...register("barcode")} />
            </FormField>
            <FormField label="QR Code" htmlFor="qr_code" error={errors.qr_code?.message}>
              <Input id="qr_code" {...register("qr_code")} />
            </FormField>

            <FormField label="Status" htmlFor="status" required>
              <Select value={status} onValueChange={(v) => setValue("status", v as ProductFormValues["status"])}>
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
              {isSubmitting ? "Saving..." : isEdit ? "Save changes" : "Create product"}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
