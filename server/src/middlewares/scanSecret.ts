import crypto from "node:crypto";
import type { NextFunction, Request, Response } from "express";
import { env } from "../config/env.js";
import { HttpError } from "../utils/HttpError.js";

function timingSafeCompare(a: string, b: string): boolean {
  const hashA = crypto.createHash("sha256").update(a).digest();
  const hashB = crypto.createHash("sha256").update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

export function requireScanSecret(req: Request, _res: Response, next: NextFunction): void {
  const headerSecret = req.headers["x-scan-secret"];
  if (typeof headerSecret !== "string" || !timingSafeCompare(headerSecret, env.SCAN_SECRET)) {
    next(new HttpError(401, "Invalid scan secret"));
    return;
  }
  next();
}
