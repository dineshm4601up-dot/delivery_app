import { z } from "zod";

export const routeFormSchema = z.object({
  route_name: z.string().trim().min(1, "Route name is required").max(150),
  description: z.string().trim().max(500).optional().or(z.literal("")),
  status: z.enum(["ACTIVE", "INACTIVE"]),
});

export type RouteFormValues = z.infer<typeof routeFormSchema>;

export const addRouteCustomerSchema = z.object({
  customer_id: z.string().uuid("Select a customer"),
});

export type AddRouteCustomerValues = z.infer<typeof addRouteCustomerSchema>;

export const assignAgentSchema = z.object({
  agent_id: z.string().uuid("Select an agent"),
});

export type AssignAgentValues = z.infer<typeof assignAgentSchema>;
