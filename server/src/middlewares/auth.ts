import type { NextFunction, Request, Response } from "express";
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
