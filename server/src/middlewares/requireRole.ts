import type { NextFunction, Request, Response } from "express";
import type { UserRole } from "../models/User.js";
import { HttpError } from "../utils/HttpError.js";

export function requireRole(...roles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new HttpError(401, "Authentication required"));
      return;
    }
    if (!roles.includes(req.user.role)) {
      next(new HttpError(403, "Insufficient permissions"));
      return;
    }
    next();
  };
}
