import type { Request, Response } from "express";
import { generateGroundedResumeDiff } from "../services/aiFeatures.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { HttpError } from "../utils/HttpError.js";
import { getParamString } from "../utils/params.js";

export const resumeDiff = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw new HttpError(401, "Authentication required");
  const result = await generateGroundedResumeDiff(req.user, getParamString(req, "jobId"));
  res.json(result);
});
