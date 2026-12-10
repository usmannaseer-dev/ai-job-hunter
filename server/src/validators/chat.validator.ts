import { z } from "zod";

export const createChatSchema = z.object({
  title: z.string().trim().min(1).max(120).optional(),
  useSearchGrounding: z.boolean().optional(),
});

export const sendMessageSchema = z.object({
  content: z.string().trim().min(1, "Message content is required").max(8000),
  useSearchGrounding: z.boolean().optional(),
});
