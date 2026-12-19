import type { NextFunction, Request, Response } from "express";
import mongoose from "mongoose";
import multer from "multer";
import { ZodError } from "zod";
import { logger } from "../config/logger.js";
import { HttpError } from "../utils/HttpError.js";

export function notFoundHandler(_req: Request, _res: Response, next: NextFunction): void {
  next(new HttpError(404, "Route not found"));
}

function isMongoDuplicateError(err: unknown): err is { code: number } {
  return (
    typeof err === "object" &&
    err !== null &&
    "code" in err &&
    (err as { code?: unknown }).code === 11000
  );
}

function isJsonSyntaxError(err: unknown): boolean {
  return err instanceof SyntaxError && "status" in err && (err as { status?: number }).status === 400;
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof HttpError) {
    res.status(err.statusCode).json({
      error: err.message,
      ...(err.details !== undefined ? { details: err.details } : {}),
    });
    return;
  }

  if (err instanceof ZodError) {
    res.status(400).json({
      error: "Validation failed",
      details: err.flatten().fieldErrors,
    });
    return;
  }

  if (err instanceof multer.MulterError) {
    const status = err.code === "LIMIT_FILE_SIZE" ? 413 : 400;
    const message =
      err.code === "LIMIT_FILE_SIZE"
        ? "Uploaded file exceeds the 5 MB size limit"
        : `File upload error: ${err.message}`;
    res.status(status).json({ error: message });
    return;
  }

  if (err instanceof mongoose.Error.CastError) {
    res.status(400).json({ error: `Invalid identifier for field "${err.path}"` });
    return;
  }

  if (err instanceof mongoose.Error.ValidationError) {
    res.status(400).json({ error: "Database validation failed" });
    return;
  }

  if (isMongoDuplicateError(err)) {
    res.status(409).json({ error: "A record with this unique value already exists" });
    return;
  }

  if (isJsonSyntaxError(err)) {
    res.status(400).json({ error: "Malformed JSON request body" });
    return;
  }

  logger.error({ err }, "Unhandled server error");
  res.status(500).json({ error: "Internal server error" });
}
