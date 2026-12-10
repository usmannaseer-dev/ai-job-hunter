import { z } from "zod";

export const connectAdsSchema = z.object({
  customerId: z.string().trim().min(3, "Customer ID is required"),
  accountName: z.string().trim().min(2, "Account name is required"),
  refreshToken: z.string().min(5, "Refresh token is required"),
});

export const generateAdCopySchema = z.object({
  productName: z.string().trim().min(2).max(120),
  audience: z.string().trim().min(2).max(200),
  tone: z.string().trim().min(2).max(60).default("professional"),
});
