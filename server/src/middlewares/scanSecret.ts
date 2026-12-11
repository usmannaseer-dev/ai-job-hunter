import type { NextFunction, Request, Response } from "express";
import { env } from "../config/env.js";
import { HttpError } from "../utils/HttpError.js";

export function requireScanSecret(req: Request, _res: Response, next: NextFunction): void {
  const headerSecret = req.headers["x-scan-secret"];
  if (typeof headerSecret !== "string" || headerSecret !== env.SCAN_SECRET) {
    next(new HttpError(401, "Invalid scan secret"));
    return;
  }
  next();
}
