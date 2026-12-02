import { z } from "zod";

export const gpsPointSchema = z.object({
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
});

export type GpsPoint = z.infer<typeof gpsPointSchema>;

export const verifyParcelScanSchema = z.object({
  delivery_attempt_id: z.string().uuid(),
  scanned_code: z.string().trim().min(1, "Scan or enter a parcel code"),
});

export type VerifyParcelScanValues = z.infer<typeof verifyParcelScanSchema>;

const varianceReasonEnum = z.enum(["SHORT_STOCK", "DAMAGED", "CUSTOMER_REJECTED", "INCORRECT_ITEM", "OTHER"]);

export const quantityItemInputSchema = z
  .object({
    order_item_id: z.string().uuid(),
    expected_quantity: z.coerce.number(),
    delivered_quantity: z.coerce.number().min(0, "Cannot be negative"),
    variance_reason: varianceReasonEnum.optional(),
  })
  .refine((v) => v.delivered_quantity === v.expected_quantity || Boolean(v.variance_reason), {
    message: "A reason is required when the delivered quantity differs from the expected quantity",
    path: ["variance_reason"],
  });

export const submitQuantitiesSchema = z.object({
  delivery_attempt_id: z.string().uuid(),
  items: z.array(quantityItemInputSchema).min(1),
});

export type SubmitQuantitiesValues = z.infer<typeof submitQuantitiesSchema>;

export const failDeliverySchema = z.object({
  failure_reason: z.enum([
    "CUSTOMER_NOT_AVAILABLE",
    "WRONG_ADDRESS",
    "CUSTOMER_REFUSED",
    "VEHICLE_ISSUE",
    "PRODUCT_DAMAGED",
    "INSUFFICIENT_QUANTITY",
    "OTHER",
  ]),
  failure_note: z.string().trim().max(500).optional().or(z.literal("")),
});

export type FailDeliveryValues = z.infer<typeof failDeliverySchema>;
