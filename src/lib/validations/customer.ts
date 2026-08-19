import { z } from "zod";

export const customerFormSchema = z.object({
  customer_code: z
    .string()
    .trim()
    .min(1, "Customer code is required")
    .max(30, "Customer code must be 30 characters or fewer"),
  customer_name: z
    .string()
    .trim()
    .min(1, "Customer name is required")
    .max(150, "Customer name must be 150 characters or fewer"),
  phone: z
    .string()
    .trim()
    .max(20, "Phone must be 20 characters or fewer")
    .optional()
    .or(z.literal("")),
  address_line: z.string().trim().min(1, "Address is required"),
  area: z.string().trim().max(100).optional().or(z.literal("")),
  city: z.string().trim().max(100).optional().or(z.literal("")),
  latitude: z
    .union([z.number(), z.nan()])
    .optional()
    .refine((v) => v === undefined || Number.isNaN(v) || (v >= -90 && v <= 90), {
      message: "Latitude must be between -90 and 90",
    }),
  longitude: z
    .union([z.number(), z.nan()])
    .optional()
    .refine((v) => v === undefined || Number.isNaN(v) || (v >= -180 && v <= 180), {
      message: "Longitude must be between -180 and 180",
    }),
  credit_limit: z.coerce.number().min(0, "Credit limit cannot be negative"),
  opening_balance: z.coerce.number(),
  status: z.enum(["ACTIVE", "INACTIVE"]),
});

export type CustomerFormValues = z.infer<typeof customerFormSchema>;
