import type { Request, Response } from "express";
import { MatchScore } from "../models/MatchScore.js";
import { scoreJobForUser } from "../services/aiMatch.service.js";
import { tailorResumeBullets } from "../services/careerAi.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { HttpError } from "../utils/HttpError.js";
import { getParamString } from "../utils/params.js";
import { toMatchView } from "../views/match.view.js";

export const scoreJob = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw new HttpError(401, "Authentication required");
  const match = await scoreJobForUser(req.user, getParamString(req, "jobId"));
  res.json({ match: toMatchView(match) });
});

export const tailorBullets = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw new HttpError(401, "Authentication required");
  const result = await tailorResumeBullets(req.user, getParamString(req, "jobId"));
  res.json(result);
});

export const listMatches = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw new HttpError(401, "Authentication required");
  const matches = await MatchScore.find({ userId: req.user._id })
    .sort({ score: -1, updatedAt: -1 })
    .limit(50);
  res.json({ matches: matches.map(toMatchView) });
});
