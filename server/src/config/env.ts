import dotenv from "dotenv";
import { z } from "zod";

dotenv.config();

const emptyToUndefined = z
  .string()
  .trim()
  .optional()
  .transform((v) => (v === "" ? undefined : v));

const normalizedUrl = z
  .string()
  .trim()
  .optional()
  .transform((v) => {
    if (!v) return "http://localhost:3000";
    return v.replace(/\/+$/, "");
  });

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(5000),
  CLIENT_URL: normalizedUrl,
  MONGODB_URI: emptyToUndefined,
  JWT_SECRET: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v && v.length >= 16 ? v : "local-dev-jwt-secret-key-min-32-characters")),
  JWT_EXPIRES_IN: z.string().default("7d"),
  SCAN_SECRET: z
    .string()
    .trim()
    .optional()
    .transform((v) => (v && v.length >= 8 ? v : "local-dev-scan-secret-key")),
  ENABLE_CRON: z
    .string()
    .optional()
    .transform((v) => v === "true"),
  GEMINI_API_KEY: emptyToUndefined,
  GEMINI_TEXT_MODEL: emptyToUndefined,
  GEMINI_FAST_MODEL: emptyToUndefined,
  GROQ_API_KEY: emptyToUndefined,
  OPENROUTER_API_KEY: emptyToUndefined,
  CLOUDFLARE_ACCOUNT_ID: emptyToUndefined,
  CLOUDFLARE_API_TOKEN: emptyToUndefined,
  HF_API_TOKEN: emptyToUndefined,
  AI_KEY_ENCRYPTION_SECRET: emptyToUndefined,
  HOST_AI_MODE: z.enum(["disabled", "admin_only", "limited"]).default("disabled"),
  DAILY_AI_LIMIT: z.coerce.number().int().min(1).max(10000).default(10),
  TELEGRAM_BOT_TOKEN: emptyToUndefined,
  TELEGRAM_CHAT_ID: emptyToUndefined,
  BREVO_API_KEY: emptyToUndefined,
  BREVO_SENDER_EMAIL: emptyToUndefined,
  ADMIN_EMAIL: emptyToUndefined,
  ADMIN_PASSWORD: emptyToUndefined,
});

const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
  console.error("Invalid environment variables:", parsed.error.flatten().fieldErrors);
  throw new Error("Invalid environment configuration");
}

if (parsed.data.NODE_ENV === "production") {
  const rawJwt = process.env.JWT_SECRET?.trim() ?? "";
  const rawScan = process.env.SCAN_SECRET?.trim() ?? "";
  if (rawJwt.length < 32) {
    throw new Error("JWT_SECRET must be set to at least 32 characters in production");
  }
  if (rawScan.length < 16) {
    throw new Error("SCAN_SECRET must be set to at least 16 characters in production");
  }
}

export const env = parsed.data;
