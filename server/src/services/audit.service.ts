import type { Request } from "express";
import type { Types } from "mongoose";
import { logger } from "../config/logger.js";
import { AuditLog, type AuditAction } from "../models/AuditLog.js";

export interface AuditContext {
  ip?: string;
  userAgent?: string;
}

export function extractAuditContext(req: Request): AuditContext {
  const ip = (req.ip || req.socket.remoteAddress || "unknown").slice(0, 100);
  const ua = (req.headers["user-agent"] || "unknown").toString().slice(0, 300);
  return { ip, userAgent: ua };
}

export async function recordAuditEvent(input: {
  userId?: Types.ObjectId | string;
  action: AuditAction;
  context?: AuditContext;
  metadata?: Record<string, string | number | boolean>;
}): Promise<void> {
  try {
    await AuditLog.create({
      userId: input.userId,
      action: input.action,
      ip: (input.context?.ip ?? "unknown").slice(0, 100),
      userAgent: (input.context?.userAgent ?? "unknown").slice(0, 300),
      metadata: input.metadata,
    });
  } catch (err) {
    logger.warn({ err, action: input.action }, "Failed to write audit log entry");
  }
}
