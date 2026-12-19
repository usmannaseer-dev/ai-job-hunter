import type { Request, Response } from "express";
import { ScanRun } from "../models/ScanRun.js";
import { getJobSourcesHealth, runJobScan } from "../services/scan.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const triggerWebhookScan = asyncHandler(async (_req: Request, res: Response) => {
  const run = await runJobScan("github-actions");
  res.json({ run });
});

export const triggerManualScan = asyncHandler(async (_req: Request, res: Response) => {
  const run = await runJobScan("manual");
  res.json({ run });
});

export const listScanRuns = asyncHandler(async (_req: Request, res: Response) => {
  const runs = await ScanRun.find({}).sort({ startedAt: -1 }).limit(20).lean();
  res.json({ runs });
});

export const listJobSources = asyncHandler(async (_req: Request, res: Response) => {
  res.json({ sources: getJobSourcesHealth() });
});
