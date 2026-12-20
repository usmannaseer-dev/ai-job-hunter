import crypto from "node:crypto";
import type { CookieOptions, NextFunction, Request, Response } from "express";
import { env } from "../config/env.js";
import { extractAuditContext, recordAuditEvent } from "../services/audit.service.js";
import { HttpError } from "../utils/HttpError.js";

export const CSRF_COOKIE_NAME = "csrf_token";
export const CSRF_HEADER_NAME = "x-csrf-token";

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

const EXEMPT_PATHS = new Set([
  "/auth/login",
  "/auth/register",
  "/auth/forgot-password",
  "/auth/reset-password",
  "/auth/demo",
  "/auth/refresh",
  "/contact",
  "/scan/run",
  "/scan/trigger",
]);

export function csrfCookieOptions(): CookieOptions {
  return {
    httpOnly: false,
    sameSite: "lax",
    secure: env.NODE_ENV === "production",
    maxAge: 30 * 24 * 60 * 60 * 1000,
    path: "/",
  };
}

export function issueCsrfToken(res: Response): string {
  const token = crypto.randomBytes(32).toString("hex");
  res.cookie(CSRF_COOKIE_NAME, token, csrfCookieOptions());
  return token;
}

function timingSafeEqualStr(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

/**
 * Double-submit cookie CSRF protection for cookie-authenticated mutations.
 * Exempts safe HTTP methods, public pre-auth endpoints, x-scan-secret webhooks,
 * and stateless Authorization: Bearer requests without a session cookie.
 */
export function csrfProtect(req: Request, _res: Response, next: NextFunction): void {
  if (SAFE_METHODS.has(req.method.toUpperCase())) {
    next();
    return;
  }

  if (EXEMPT_PATHS.has(req.path)) {
    next();
    return;
  }

  const hasSessionCookie = typeof req.cookies?.token === "string" && req.cookies.token.length > 0;
  if (!hasSessionCookie) {
    next();
    return;
  }

  const origin = req.headers.origin;
  if (typeof origin === "string" && origin.replace(/\/+$/, "") !== env.CLIENT_URL) {
    void recordAuditEvent({
      action: "security.csrf.rejected",
      context: extractAuditContext(req),
      metadata: { reason: "origin_mismatch", path: req.path },
    });
    next(new HttpError(403, "Invalid request origin"));
    return;
  }

  const cookieToken = req.cookies?.[CSRF_COOKIE_NAME];
  const headerToken = req.headers[CSRF_HEADER_NAME];

  if (
    typeof cookieToken !== "string" ||
    typeof headerToken !== "string" ||
    cookieToken.length < 16 ||
    !timingSafeEqualStr(cookieToken, headerToken)
  ) {
    void recordAuditEvent({
      action: "security.csrf.rejected",
      context: extractAuditContext(req),
      metadata: { reason: "token_mismatch", path: req.path },
    });
    next(new HttpError(403, "Invalid or missing CSRF token"));
    return;
  }

  next();
}
