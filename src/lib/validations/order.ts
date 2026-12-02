import { z } from "zod";

export const orderItemInputSchema = z.object({
  product_id: z.string().uuid("Select a product"),
  quantity: z.coerce.number().positive("Quantity must be greater than 0"),
  unit_price: z.coerce.number().min(0, "Price cannot be negative"),
});

export const orderFormSchema = z.object({
  customer_id: z.string().uuid("Select a customer"),
  remarks: z.string().trim().max(500).optional().or(z.literal("")),
  items: z.array(orderItemInputSchema).min(1, "Add at least one product"),
});

export type OrderItemInput = z.infer<typeof orderItemInputSchema>;
export type OrderFormValues = z.infer<typeof orderFormSchema>;
