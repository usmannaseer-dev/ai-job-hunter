import crypto from "node:crypto";
import { env } from "../config/env.js";

const ALGO = "aes-256-gcm";

function deriveMasterKey(secret: string): Buffer {
  return crypto.createHash("sha256").update(secret).digest();
}

function getPrimarySecret(): string {
  return env.AI_KEY_ENCRYPTION_SECRET?.trim() || env.JWT_SECRET;
}

export function encryptSecretKey(plainKey: string): string {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv(ALGO, deriveMasterKey(getPrimarySecret()), iv);
  const encrypted = Buffer.concat([cipher.update(plainKey, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString("hex")}:${tag.toString("hex")}:${encrypted.toString("hex")}`;
}

export function decryptSecretKey(payload: string): string {
  const parts = payload.split(":");
  if (parts.length !== 3) throw new Error("Invalid encrypted key payload");
  const [ivHex, tagHex, dataHex] = parts;

  const trySecret = (secret: string): string => {
    const decipher = crypto.createDecipheriv(
      ALGO,
      deriveMasterKey(secret),
      Buffer.from(ivHex, "hex")
    );
    decipher.setAuthTag(Buffer.from(tagHex, "hex"));
    return Buffer.concat([decipher.update(Buffer.from(dataHex, "hex")), decipher.final()]).toString(
      "utf8"
    );
  };

  try {
    return trySecret(getPrimarySecret());
  } catch {
    // Graceful fallback if key was encrypted before AI_KEY_ENCRYPTION_SECRET was set
    if (env.AI_KEY_ENCRYPTION_SECRET && env.AI_KEY_ENCRYPTION_SECRET !== env.JWT_SECRET) {
      return trySecret(env.JWT_SECRET);
    }
    throw new Error("Could not decrypt stored API key");
  }
}

export function maskApiKey(rawKey: string): string {
  const trimmed = rawKey.trim();
  if (trimmed.length <= 8) return "••••••••";
  return `${trimmed.slice(0, 4)}••••${trimmed.slice(-4)}`;
}
