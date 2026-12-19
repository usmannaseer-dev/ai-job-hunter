import bcrypt from "bcryptjs";
import jwt, { type SignOptions } from "jsonwebtoken";
import { env } from "../config/env.js";
import { User, type IUser } from "../models/User.js";
import { HttpError } from "../utils/HttpError.js";
import { recordAuditEvent, type AuditContext } from "./audit.service.js";

export const BCRYPT_ROUNDS = env.NODE_ENV === "test" ? 4 : 12;
export const MAX_FAILED_LOGIN_ATTEMPTS = 5;
export const LOCKOUT_DURATION_MS = 15 * 60 * 1000; // 15 minutes

export interface JwtPayload {
  sub: string;
}

export function signToken(user: IUser): string {
  const options: SignOptions = { expiresIn: env.JWT_EXPIRES_IN as SignOptions["expiresIn"] };
  return jwt.sign({ sub: String(user._id) }, env.JWT_SECRET, options);
}

export function verifyToken(token: string): JwtPayload {
  try {
    const decoded = jwt.verify(token, env.JWT_SECRET) as JwtPayload;
    if (!decoded || typeof decoded.sub !== "string") {
      throw new HttpError(401, "Invalid token");
    }
    return decoded;
  } catch {
    throw new HttpError(401, "Invalid or expired authentication token");
  }
}

function getHashCost(hash: string): number {
  const match = hash.match(/^\$2[aby]\$(\d{2})\$/);
  return match ? Number(match[1]) : 0;
}

export async function registerUser(
  input: { email: string; password: string; name: string },
  auditContext?: AuditContext
): Promise<{ user: IUser; token: string }> {
  const email = input.email.toLowerCase();
  const existing = await User.findOne({ email });
  if (existing) {
    throw new HttpError(409, "An account with this email already exists");
  }
  const passwordHash = await bcrypt.hash(input.password, BCRYPT_ROUNDS);
  const user = await User.create({ email, passwordHash, name: input.name });

  await recordAuditEvent({
    userId: user._id as IUser["_id"] & string,
    action: "auth.register",
    context: auditContext,
  });

  return { user, token: signToken(user) };
}

export async function loginUser(
  input: { email: string; password: string },
  auditContext?: AuditContext
): Promise<{ user: IUser; token: string }> {
  const email = input.email.toLowerCase();
  const user = await User.findOne({ email });
  if (!user) {
    await recordAuditEvent({
      action: "auth.login.failed",
      context: auditContext,
      metadata: { reason: "unknown_email" },
    });
    throw new HttpError(401, "Invalid email or password");
  }

  if (user.lockUntil && user.lockUntil.getTime() > Date.now()) {
    await recordAuditEvent({
      userId: user._id as IUser["_id"] & string,
      action: "auth.login.locked",
      context: auditContext,
      metadata: { remainingSeconds: Math.ceil((user.lockUntil.getTime() - Date.now()) / 1000) },
    });
    throw new HttpError(
      423,
      "Account temporarily locked due to too many failed login attempts. Please try again in 15 minutes."
    );
  }

  const valid = await bcrypt.compare(input.password, user.passwordHash);
  if (!valid) {
    const nextAttempts = (user.failedLoginAttempts ?? 0) + 1;
    user.failedLoginAttempts = nextAttempts;
    if (nextAttempts >= MAX_FAILED_LOGIN_ATTEMPTS) {
      user.lockUntil = new Date(Date.now() + LOCKOUT_DURATION_MS);
    }
    await user.save();

    await recordAuditEvent({
      userId: user._id as IUser["_id"] & string,
      action: nextAttempts >= MAX_FAILED_LOGIN_ATTEMPTS ? "auth.login.locked" : "auth.login.failed",
      context: auditContext,
      metadata: { attempts: nextAttempts },
    });

    if (nextAttempts >= MAX_FAILED_LOGIN_ATTEMPTS) {
      throw new HttpError(
        423,
        "Account temporarily locked due to too many failed login attempts. Please try again in 15 minutes."
      );
    }
    throw new HttpError(401, "Invalid email or password");
  }

  let dirty = false;
  if (user.failedLoginAttempts > 0 || user.lockUntil) {
    user.failedLoginAttempts = 0;
    user.lockUntil = undefined;
    dirty = true;
  }
  // Transparently upgrade legacy lower-cost bcrypt hashes in production
  if (getHashCost(user.passwordHash) < BCRYPT_ROUNDS) {
    user.passwordHash = await bcrypt.hash(input.password, BCRYPT_ROUNDS);
    dirty = true;
  }
  if (dirty) {
    await user.save();
  }

  await recordAuditEvent({
    userId: user._id as IUser["_id"] & string,
    action: "auth.login.success",
    context: auditContext,
  });

  return { user, token: signToken(user) };
}

export async function getUserById(id: string): Promise<IUser> {
  const user = await User.findById(id);
  if (!user) throw new HttpError(404, "User not found");
  return user;
}
