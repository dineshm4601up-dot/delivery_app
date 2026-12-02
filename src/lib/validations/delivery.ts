import { z } from "zod";

export const assignDeliverySchema = z.object({
  route_id: z.string().uuid("Select a route"),
  scheduled_date: z.string().min(1, "Select a date"),
  priority: z.enum(["LOW", "MEDIUM", "HIGH"]),
  sequence_number: z.coerce.number().int().positive().optional(),
  instructions: z.string().trim().max(500).optional().or(z.literal("")),
});

export type AssignDeliveryValues = z.infer<typeof assignDeliverySchema>;
