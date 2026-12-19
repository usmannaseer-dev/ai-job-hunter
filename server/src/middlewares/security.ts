import type { NextFunction, Request, Response } from "express";

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

/**
 * Recursively strips MongoDB operator keys (starting with "$" or containing ".")
 * and prototype-pollution keys ("__proto__", "constructor", "prototype").
 */
export function sanitizeNoSqlPayload<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => sanitizeNoSqlPayload(item)) as unknown as T;
  }
  if (!isPlainObject(value)) {
    return value;
  }

  const cleaned: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(value)) {
    if (
      key.startsWith("$") ||
      key.includes(".") ||
      key === "__proto__" ||
      key === "constructor" ||
      key === "prototype"
    ) {
      continue;
    }
    cleaned[key] = sanitizeNoSqlPayload(val);
  }
  return cleaned as T;
}

function setExpressQuery(req: Request, value: Record<string, unknown>): void {
  Object.defineProperty(req, "query", {
    value,
    writable: true,
    configurable: true,
    enumerable: true,
  });
}

/**
 * Express-5-safe NoSQL injection sanitizer for body, query, and params.
 */
export function mongoSanitize(req: Request, _res: Response, next: NextFunction): void {
  if (req.body && typeof req.body === "object") {
    req.body = sanitizeNoSqlPayload(req.body);
  }
  if (req.params && typeof req.params === "object") {
    const cleanedParams = sanitizeNoSqlPayload(req.params);
    Object.keys(req.params).forEach((k) => {
      if (!(k in cleanedParams)) {
        delete req.params[k];
      }
    });
    Object.assign(req.params, cleanedParams);
  }
  if (req.query && typeof req.query === "object") {
    const cleanedQuery = sanitizeNoSqlPayload(req.query as Record<string, unknown>);
    setExpressQuery(req, cleanedQuery);
  }
  next();
}

/**
 * Express-5-safe HTTP Parameter Pollution (HPP) guard.
 * Collapses repeated query parameters (?a=1&a=2) to the last value unless allowlisted.
 */
export function hppGuard(allowlist: readonly string[] = []) {
  const allowed = new Set(allowlist);
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.query || typeof req.query !== "object") {
      next();
      return;
    }

    const collapsed: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(req.query)) {
      if (Array.isArray(val) && !allowed.has(key)) {
        collapsed[key] = val[val.length - 1];
      } else {
        collapsed[key] = val;
      }
    }
    setExpressQuery(req, collapsed);
    next();
  };
}
