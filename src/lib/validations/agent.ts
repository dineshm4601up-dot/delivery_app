import { z } from "zod";

export const createAgentFormSchema = z.object({
  full_name: z.string().trim().min(1, "Agent name is required").max(150),
  email: z.string().trim().email("Enter a valid email address"),
  phone: z.string().trim().max(20).optional().or(z.literal("")),
  employee_code: z.string().trim().min(1, "Employee code is required").max(30),
  status: z.enum(["ACTIVE", "INACTIVE"]),
});

export type CreateAgentFormValues = z.infer<typeof createAgentFormSchema>;

export const editAgentFormSchema = createAgentFormSchema.omit({ email: true });

export type EditAgentFormValues = z.infer<typeof editAgentFormSchema>;
