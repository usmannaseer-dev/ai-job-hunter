import crypto from "node:crypto";
import { env } from "../config/env.js";
import type { IUser } from "../models/User.js";
import { HttpError } from "../utils/HttpError.js";

const ALGO = "aes-256-gcm";

function deriveKey(): Buffer {
  return crypto.createHash("sha256").update(env.JWT_SECRET).digest();
}

export function encryptApiKey(plainKey: string): string {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv(ALGO, deriveKey(), iv);
  const encrypted = Buffer.concat([cipher.update(plainKey, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString("hex")}:${tag.toString("hex")}:${encrypted.toString("hex")}`;
}

export function decryptApiKey(payload: string): string {
  const parts = payload.split(":");
  if (parts.length !== 3) throw new Error("Invalid encrypted API key");
  const [ivHex, tagHex, dataHex] = parts;
  const decipher = crypto.createDecipheriv(ALGO, deriveKey(), Buffer.from(ivHex, "hex"));
  decipher.setAuthTag(Buffer.from(tagHex, "hex"));
  return Buffer.concat([decipher.update(Buffer.from(dataHex, "hex")), decipher.final()]).toString(
    "utf8"
  );
}

function getTodayUtc(): string {
  return new Date().toISOString().slice(0, 10);
}

/**
 * Controls access to the host's main GEMINI_API_KEY based on env.HOST_AI_MODE:
 * - BYOK users (who saved their own Gemini API key): always allowed using their own key (0 host cost).
 * - HOST_AI_MODE="disabled": host API key is completely stopped for everyone (including admins).
 * - HOST_AI_MODE="admin_only": only role==="admin" may use the host API key.
 * - HOST_AI_MODE="limited": admins unlimited; regular users capped at env.DAILY_AI_LIMIT/day.
 */
export async function consumeAiQuotaAndResolveKey(user: IUser): Promise<string | undefined> {
  if (user.encryptedGeminiApiKey) {
    return decryptApiKey(user.encryptedGeminiApiKey);
  }

  if (env.HOST_AI_MODE === "disabled") {
    throw new HttpError(
      503,
      "Host AI API is currently paused to protect account credits. Add your own free Google AI Studio key in Profile & Settings."
    );
  }

  if (env.HOST_AI_MODE === "admin_only") {
    if (user.role !== "admin") {
      throw new HttpError(
        403,
        "Host AI API is restricted to admin accounts. Add your own free Google AI Studio key in Profile & Settings."
      );
    }
    return undefined;
  }

  if (user.role === "admin") {
    return undefined;
  }

  const today = getTodayUtc();
  if (user.aiUsageDate !== today) {
    user.aiUsageDate = today;
    user.aiCallsToday = 0;
  }

  if (user.aiCallsToday >= env.DAILY_AI_LIMIT) {
    throw new HttpError(
      429,
      `Daily free AI limit reached (${env.DAILY_AI_LIMIT}/${env.DAILY_AI_LIMIT}). Add your own free Google AI Studio API key in Profile & Settings for unlimited access.`
    );
  }

  user.aiCallsToday += 1;
  await user.save();
  return undefined;
}
