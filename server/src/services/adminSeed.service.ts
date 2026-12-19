import bcrypt from "bcryptjs";
import { env } from "../config/env.js";
import { logger } from "../config/logger.js";
import { User } from "../models/User.js";
import { BCRYPT_ROUNDS } from "./auth.service.js";

/**
 * Idempotently seeds or promotes the admin user specified by ADMIN_EMAIL and ADMIN_PASSWORD.
 * Never logs credentials. Skips cleanly if env vars are unset.
 */
export async function seedAdminFromEnv(overrides?: {
  email?: string;
  password?: string;
}): Promise<{ seeded: boolean; action: "skipped" | "created" | "promoted" | "unchanged" }> {
  const email = (overrides?.email ?? env.ADMIN_EMAIL)?.trim().toLowerCase();
  const password = overrides?.password ?? env.ADMIN_PASSWORD;

  if (!email || !password) {
    return { seeded: false, action: "skipped" };
  }
  if (!email.includes("@") || password.length < 8) {
    logger.warn("ADMIN_EMAIL or ADMIN_PASSWORD did not meet minimum format; skipping admin seed");
    return { seeded: false, action: "skipped" };
  }

  const existing = await User.findOne({ email });
  if (existing) {
    if (existing.role !== "admin") {
      existing.role = "admin";
      await existing.save();
      logger.info({ userId: String(existing._id) }, "Promoted existing account to admin role");
      return { seeded: true, action: "promoted" };
    }
    return { seeded: true, action: "unchanged" };
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
  const created = await User.create({
    email,
    passwordHash,
    name: "Platform Admin",
    role: "admin",
  });
  logger.info({ userId: String(created._id) }, "Seeded initial admin account from environment");
  return { seeded: true, action: "created" };
}
