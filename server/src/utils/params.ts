import type { Request } from "express";
import { HttpError } from "./HttpError.js";

export function getParamString(req: Request, key = "id"): string {
  const value = req.params[key];
  if (typeof value !== "string" || !value) {
    throw new HttpError(400, `Invalid route parameter: ${key}`);
  }
  return value;
}
