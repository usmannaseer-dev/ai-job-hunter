import type { NextFunction, Request, Response } from "express";
import { OPERATION_COSTS, type OperationFeature } from "../config/pricing.js";
import { getBalance } from "../services/credit.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { HttpError } from "../utils/HttpError.js";

export function requireCredits(feature: OperationFeature) {
  return asyncHandler(async (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) {
      throw new HttpError(401, "Authentication required");
    }
    const cost = OPERATION_COSTS[feature].credits;
    const balance = await getBalance(String(req.user._id));
    if (balance < cost) {
      throw new HttpError(402, `Insufficient credits. Required ${cost}, available ${balance}.`);
    }
    next();
  });
}
