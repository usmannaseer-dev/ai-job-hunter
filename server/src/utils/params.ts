import type { Request } from "express";
import { HttpError } from "./HttpError.js";

export function getParamString(req: Request, key = "id"): string {
  const val = req.params[key];
  if (typeof val !== "string" || !val) {
    throw new HttpError(400, `Invalid route parameter: ${key}`);
  }
  return val;
}
