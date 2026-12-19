import type { NextFunction, Request, Response } from "express";
import type { UserRole } from "../models/User.js";
import { extractAuditContext, recordAuditEvent } from "../services/audit.service.js";
import { getUserById, verifyToken } from "../services/auth.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { HttpError } from "../utils/HttpError.js";

function extractToken(req: Request): string | null {
  const cookieToken = req.cookies?.token as string | undefined;
  if (cookieToken) return cookieToken;
  const authHeader = req.headers.authorization;
  if (authHeader?.startsWith("Bearer ")) {
    return authHeader.slice("Bearer ".length).trim();
  }
  return null;
}

export const authenticate = asyncHandler(
  async (req: Request, _res: Response, next: NextFunction) => {
    const token = extractToken(req);
    if (!token) throw new HttpError(401, "Authentication required");
    const payload = verifyToken(token);
    const user = await getUserById(payload.sub);
    if (payload.tv !== undefined && payload.tv !== (user.tokenVersion ?? 0)) {
      throw new HttpError(401, "Session has been revoked. Please sign in again.");
    }
    req.user = user;
    next();
  }
);

export function requireRole(...allowedRoles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new HttpError(401, "Authentication required"));
      return;
    }
    if (!allowedRoles.includes(req.user.role)) {
      void recordAuditEvent({
        userId: String(req.user._id),
        action: "security.rbac.denied",
        context: extractAuditContext(req),
        metadata: { path: req.originalUrl, role: req.user.role },
      });
      next(new HttpError(403, "Admin privileges required"));
      return;
    }
    next();
  };
}

export const requireAdmin = requireRole("admin");
