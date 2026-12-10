import { z } from "zod";

export const createMediaSchema = z.object({
  prompt: z.string().trim().min(3, "Prompt must be at least 3 characters").max(2000),
});
