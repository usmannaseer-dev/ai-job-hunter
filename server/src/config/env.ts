import dotenv from "dotenv";
import { z } from "zod";

dotenv.config();

const emptyToUndefined = z.string().trim().optional().transform((v) => (v === "" ? undefined : v));

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(5000),
  CLIENT_URL: z.string().url().default("http://localhost:5173"),
  JWT_SECRET: z.string().min(16).default("local-dev-jwt-secret-key-min-32-characters"),
  JWT_EXPIRES_IN: z.string().default("7d"),
  ENCRYPTION_KEY: z
    .string()
    .regex(/^[0-9a-fA-F]{64}$/, "ENCRYPTION_KEY must be a 64-char hex string")
    .default("0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef"),
  MONGODB_URI: emptyToUndefined,
  REDIS_URL: emptyToUndefined,
  GEMINI_API_KEY: emptyToUndefined,
  GEMINI_TEXT_MODEL: emptyToUndefined,
  GEMINI_AGENT_MODEL: emptyToUndefined,
  GEMINI_IMAGE_MODEL: emptyToUndefined,
  VEO_MODEL: emptyToUndefined,
  LYRIA_MODEL: emptyToUndefined,
  PADDLE_API_KEY: emptyToUndefined,
  PADDLE_WEBHOOK_SECRET: emptyToUndefined,
  GOOGLE_ADS_DEVELOPER_TOKEN: emptyToUndefined,
  GOOGLE_ADS_CLIENT_ID: emptyToUndefined,
  GOOGLE_ADS_CLIENT_SECRET: emptyToUndefined,
  GCS_BUCKET: emptyToUndefined,
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error("Invalid environment variables:", parsed.error.flatten().fieldErrors);
  throw new Error("Invalid environment configuration");
}

if (parsed.data.NODE_ENV === "production") {
  const requiredInProd = ["MONGODB_URI", "REDIS_URL", "GEMINI_API_KEY"] as const;
  for (const key of requiredInProd) {
    if (!parsed.data[key]) {
      throw new Error(`Missing required production environment variable: ${key}`);
    }
  }
}

export const env = parsed.data;
