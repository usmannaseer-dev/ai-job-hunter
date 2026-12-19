import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import jwt, { type SignOptions } from "jsonwebtoken";
import { env } from "../config/env.js";
import { Application } from "../models/Application.js";
import { ChatMessage } from "../models/ChatMessage.js";
import { MatchScore } from "../models/MatchScore.js";
import { RefreshToken } from "../models/RefreshToken.js";
import { User, type IUser } from "../models/User.js";
import { HttpError } from "../utils/HttpError.js";
import { recordAuditEvent, type AuditContext } from "./audit.service.js";
import { deleteAllUserRagVectors } from "./rag/indexer.js";

export const BCRYPT_ROUNDS = env.NODE_ENV === "test" ? 4 : 12;
export const MAX_FAILED_LOGIN_ATTEMPTS = 5;
export const LOCKOUT_DURATION_MS = 15 * 60 * 1000; // 15 minutes
export const ACCESS_TOKEN_TTL_MS = 15 * 60 * 1000; // 15 minutes
export const REFRESH_TOKEN_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days

export interface JwtPayload {
  sub: string;
  tv?: number;
}

export function hashRefreshToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
}

export function signToken(user: IUser): string {
  const options: SignOptions = { expiresIn: "15m" };
  return jwt.sign({ sub: String(user._id), tv: user.tokenVersion ?? 0 }, env.JWT_SECRET, options);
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

export async function createRefreshSession(
  user: IUser,
  auditContext?: AuditContext,
  existingFamilyId?: string
): Promise<{ rawToken: string; tokenHash: string; familyId: string }> {
  const rawToken = crypto.randomBytes(48).toString("hex");
  const tokenHash = hashRefreshToken(rawToken);
  const familyId = existingFamilyId ?? crypto.randomBytes(16).toString("hex");

  await RefreshToken.create({
    userId: user._id,
    tokenHash,
    familyId,
    expiresAt: new Date(Date.now() + REFRESH_TOKEN_TTL_MS),
    ip: (auditContext?.ip ?? "unknown").slice(0, 100),
    userAgent: (auditContext?.userAgent ?? "unknown").slice(0, 300),
  });

  return { rawToken, tokenHash, familyId };
}

export async function rotateRefreshToken(
  rawToken: string,
  auditContext?: AuditContext
): Promise<{ user: IUser; accessToken: string; refreshToken: string }> {
  if (!rawToken || rawToken.length < 32) {
    throw new HttpError(401, "Invalid refresh token");
  }

  const tokenHash = hashRefreshToken(rawToken);
  const existing = await RefreshToken.findOne({ tokenHash });
  if (!existing) {
    throw new HttpError(401, "Invalid or expired refresh token");
  }

  if (existing.revokedAt) {
    // Reuse of an already-rotated token indicates possible theft: revoke entire family
    await RefreshToken.updateMany(
      { familyId: existing.familyId, revokedAt: { $exists: false } },
      { $set: { revokedAt: new Date() } }
    );
    await recordAuditEvent({
      userId: String(existing.userId),
      action: "auth.refresh.reuse_detected",
      context: auditContext,
      metadata: { familyId: existing.familyId },
    });
    throw new HttpError(401, "Refresh token reuse detected. Please sign in again.");
  }

  if (existing.expiresAt.getTime() <= Date.now()) {
    throw new HttpError(401, "Refresh token expired. Please sign in again.");
  }

  const user = await User.findById(existing.userId);
  if (!user) {
    throw new HttpError(401, "Account not found");
  }

  const next = await createRefreshSession(user, auditContext, existing.familyId);
  existing.revokedAt = new Date();
  existing.replacedByHash = next.tokenHash;
  await existing.save();

  await recordAuditEvent({
    userId: String(user._id),
    action: "auth.refresh",
    context: auditContext,
  });

  return {
    user,
    accessToken: signToken(user),
    refreshToken: next.rawToken,
  };
}

export async function revokeRefreshToken(rawToken: string | undefined): Promise<void> {
  if (!rawToken) return;
  const tokenHash = hashRefreshToken(rawToken);
  await RefreshToken.updateOne(
    { tokenHash, revokedAt: { $exists: false } },
    { $set: { revokedAt: new Date() } }
  );
}

export async function logoutAllDevices(userId: string, auditContext?: AuditContext): Promise<void> {
  await Promise.all([
    User.updateOne({ _id: userId }, { $inc: { tokenVersion: 1 } }),
    RefreshToken.updateMany(
      { userId, revokedAt: { $exists: false } },
      { $set: { revokedAt: new Date() } }
    ),
  ]);

  await recordAuditEvent({
    userId,
    action: "auth.logout_all",
    context: auditContext,
  });
}

function getHashCost(hash: string): number {
  const match = hash.match(/^\$2[aby]\$(\d{2})\$/);
  return match ? Number(match[1]) : 0;
}

export async function registerUser(
  input: { email: string; password: string; name: string },
  auditContext?: AuditContext
): Promise<{ user: IUser; token: string; refreshToken: string }> {
  const email = input.email.toLowerCase();
  const existing = await User.findOne({ email });
  if (existing) {
    throw new HttpError(409, "An account with this email already exists");
  }
  const passwordHash = await bcrypt.hash(input.password, BCRYPT_ROUNDS);
  const user = await User.create({ email, passwordHash, name: input.name });
  const session = await createRefreshSession(user, auditContext);

  await recordAuditEvent({
    userId: String(user._id),
    action: "auth.register",
    context: auditContext,
  });

  return { user, token: signToken(user), refreshToken: session.rawToken };
}

export async function loginUser(
  input: { email: string; password: string },
  auditContext?: AuditContext
): Promise<{ user: IUser; token: string; refreshToken: string }> {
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
      userId: String(user._id),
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
      userId: String(user._id),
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
  if (getHashCost(user.passwordHash) < BCRYPT_ROUNDS) {
    user.passwordHash = await bcrypt.hash(input.password, BCRYPT_ROUNDS);
    dirty = true;
  }
  if (dirty) {
    await user.save();
  }

  const session = await createRefreshSession(user, auditContext);

  await recordAuditEvent({
    userId: String(user._id),
    action: "auth.login.success",
    context: auditContext,
  });

  return { user, token: signToken(user), refreshToken: session.rawToken };
}

export async function getUserById(id: string): Promise<IUser> {
  const user = await User.findById(id);
  if (!user) throw new HttpError(404, "User not found");
  return user;
}

export async function deleteUserAccount(
  user: IUser,
  password: string,
  auditContext?: AuditContext
): Promise<void> {
  if (user.email.toLowerCase() === "demo@aijobhunter.dev") {
    throw new HttpError(403, "The shared demo account cannot be deleted");
  }

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    await recordAuditEvent({
      userId: String(user._id),
      action: "auth.account.delete_failed",
      context: auditContext,
      metadata: { reason: "invalid_password" },
    });
    throw new HttpError(401, "Incorrect password");
  }

  const userId = user._id;
  await Promise.all([
    Application.deleteMany({ userId }),
    MatchScore.deleteMany({ userId }),
    ChatMessage.deleteMany({ userId }),
    RefreshToken.deleteMany({ userId }),
    deleteAllUserRagVectors(String(userId)),
    User.deleteOne({ _id: userId }),
  ]);

  await recordAuditEvent({
    action: "auth.account.deleted",
    context: auditContext,
    metadata: { deletedUserId: String(userId) },
  });
}
