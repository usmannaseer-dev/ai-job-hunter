import type { Request, Response } from "express";
import {
  createCheckoutSession,
  getPlans,
  getUserSubscription,
  handleBillingWebhook,
} from "../services/billing.service.js";
import { getBalance, getLedger } from "../services/credit.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { HttpError } from "../utils/HttpError.js";

export const plans = asyncHandler(async (_req: Request, res: Response) => {
  res.json({ plans: getPlans() });
});

export const credits = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw new HttpError(401, "Authentication required");
  }
  const userId = String(req.user._id);
  const [balance, subscription] = await Promise.all([
    getBalance(userId),
    getUserSubscription(userId),
  ]);
  res.json({
    balance,
    plan: req.user.plan,
    subscription,
  });
});

export const ledger = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw new HttpError(401, "Authentication required");
  }
  const entries = await getLedger(String(req.user._id));
  res.json({ entries });
});

export const checkout = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) {
    throw new HttpError(401, "Authentication required");
  }
  const session = await createCheckoutSession({
    userId: String(req.user._id),
    plan: req.body.plan,
  });
  res.json(session);
});

export const webhook = asyncHandler(async (req: Request, res: Response) => {
  const signature = req.headers["paddle-signature"] as string | undefined;
  const rawBody = JSON.stringify(req.body);
  const result = await handleBillingWebhook({
    rawBody,
    signature,
    payload: req.body,
  });
  res.json(result);
});
