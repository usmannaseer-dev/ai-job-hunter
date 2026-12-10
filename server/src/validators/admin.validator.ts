import { z } from "zod";

export const updateUserSchema = z.object({
  role: z.enum(["user", "admin"]).optional(),
  isActive: z.boolean().optional(),
  grantCredits: z.number().int().positive().max(1000000).optional(),
  reason: z.string().trim().min(2).max(200).optional(),
});
