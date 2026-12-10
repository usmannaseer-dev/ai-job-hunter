import type { Request, Response } from "express";
import {
  connectAdsAccount,
  disconnectAdsAccount,
  fetchWeeklyReport,
  generateAdCopy,
  listAdsAccounts,
  toAdsAccountView,
} from "../services/ads.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { HttpError } from "../utils/HttpError.js";
import { getParamString } from "../utils/params.js";

export const listAccounts = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw new HttpError(401, "Authentication required");
  const accounts = await listAdsAccounts(String(req.user._id));
  res.json({ accounts: accounts.map(toAdsAccountView) });
});

export const connectAccount = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw new HttpError(401, "Authentication required");
  const account = await connectAdsAccount({
    userId: String(req.user._id),
    customerId: req.body.customerId,
    accountName: req.body.accountName,
    refreshToken: req.body.refreshToken,
  });
  res.status(201).json({ account: toAdsAccountView(account) });
});

export const removeAccount = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw new HttpError(401, "Authentication required");
  await disconnectAdsAccount(String(req.user._id), getParamString(req));
  res.json({ ok: true });
});

export const createAdCopy = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw new HttpError(401, "Authentication required");
  const copy = await generateAdCopy({
    userId: String(req.user._id),
    productName: req.body.productName,
    audience: req.body.audience,
    tone: req.body.tone,
  });
  res.json({ copy });
});

export const getReport = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw new HttpError(401, "Authentication required");
  const report = await fetchWeeklyReport(String(req.user._id), getParamString(req));
  res.json({ report });
});
