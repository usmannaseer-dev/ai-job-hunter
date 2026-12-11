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
 * Enforces daily AI quota for non-admin users consuming the host's main API key.
 * - Admins: unlimited using host key.
 * - BYOK users (saved their own Gemini API key): unlimited using their own key.
 * - Standard users: capped at env.DAILY_AI_LIMIT calls/day on the host key.
 */
export async function consumeAiQuotaAndResolveKey(user: IUser): Promise<string | undefined> {
  if (user.encryptedGeminiApiKey) {
    return decryptApiKey(user.encryptedGeminiApiKey);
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
