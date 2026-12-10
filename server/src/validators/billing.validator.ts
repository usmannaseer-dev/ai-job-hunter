import { z } from "zod";

export const checkoutSchema = z.object({
  plan: z.enum(["starter", "pro"]),
});

export const webhookSchema = z.object({
  eventId: z.string().min(1),
  eventType: z.enum(["subscription.activated", "subscription.renewed", "subscription.canceled"]),
  userId: z.string().min(1),
  plan: z.enum(["free", "starter", "pro"]),
  externalId: z.string().optional(),
});
