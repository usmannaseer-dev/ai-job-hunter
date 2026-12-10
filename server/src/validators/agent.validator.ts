import { z } from "zod";

export const createAgentTaskSchema = z.object({
  goal: z.string().trim().min(5, "Goal must be at least 5 characters").max(2000),
  targetUrl: z.string().url("Valid target URL is required"),
});
