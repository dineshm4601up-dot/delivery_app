import { z } from "zod";

export const productFormSchema = z.object({
  product_code: z
    .string()
    .trim()
    .min(1, "Product code is required")
    .max(30, "Product code must be 30 characters or fewer"),
  product_name: z
    .string()
    .trim()
    .min(1, "Product name is required")
    .max(150, "Product name must be 150 characters or fewer"),
  category_id: z.string().uuid().nullable(),
  unit: z.string().trim().min(1, "Unit is required").max(20, "Unit must be 20 characters or fewer"),
  barcode: z.string().trim().max(100).optional().or(z.literal("")),
  qr_code: z.string().trim().max(100).optional().or(z.literal("")),
  status: z.enum(["ACTIVE", "INACTIVE"]),
});

export type ProductFormValues = z.infer<typeof productFormSchema>;

export const categoryFormSchema = z.object({
  name: z.string().trim().min(1, "Category name is required").max(80),
});

export type CategoryFormValues = z.infer<typeof categoryFormSchema>;
