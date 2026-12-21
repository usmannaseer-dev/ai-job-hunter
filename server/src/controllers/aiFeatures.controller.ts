import type { Request, Response } from "express";
import {
  analyzeAtsGap,
  analyzeJobDescription,
  buildSkillGapRoadmap,
  evaluateMockInterviewAnswer,
  generateCoverLetterOrFollowUp,
  generateGroundedResumeDiff,
  getCompanyIntelligence,
  getUserApplicationAnalytics,
} from "../services/aiFeatures.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { HttpError } from "../utils/HttpError.js";
import { getParamString } from "../utils/params.js";

export const resumeDiff = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw new HttpError(401, "Authentication required");
  const result = await generateGroundedResumeDiff(req.user, getParamString(req, "jobId"));
  res.json(result);
});

export const atsGap = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw new HttpError(401, "Authentication required");
  const result = await analyzeAtsGap(
    req.user,
    req.body.jobDescription as string,
    req.body.jobTitle as string | undefined
  );
  res.json(result);
});

export const coverLetter = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw new HttpError(401, "Authentication required");
  const result = await generateCoverLetterOrFollowUp({
    user: req.user,
    jobTitle: req.body.jobTitle as string,
    company: req.body.company as string,
    jobDescription: req.body.jobDescription as string,
    kind: req.body.kind as "cover_letter" | "follow_up",
    tone: req.body.tone as "concise" | "warm" | "technical" | undefined,
  });
  res.json(result);
});

export const jdAnalyze = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw new HttpError(401, "Authentication required");
  const result = await analyzeJobDescription({
    user: req.user,
    jobTitle: req.body.jobTitle as string,
    company: req.body.company as string,
    description: req.body.description as string,
  });
  res.json(result);
});

export const mockInterview = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw new HttpError(401, "Authentication required");
  const result = await evaluateMockInterviewAnswer({
    user: req.user,
    question: req.body.question as string,
    answer: req.body.answer as string,
    roleTitle: req.body.roleTitle as string | undefined,
  });
  res.json(result);
});

export const skillRoadmap = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw new HttpError(401, "Authentication required");
  const result = buildSkillGapRoadmap({
    currentSkills: req.user.skills,
    targetSkills: req.body.targetSkills as string[],
    weeklyHours: req.body.weeklyHours as number | undefined,
  });
  res.json(result);
});

export const applicationAnalytics = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw new HttpError(401, "Authentication required");
  const result = await getUserApplicationAnalytics(String(req.user._id));
  res.json(result);
});

export const companyIntel = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw new HttpError(401, "Authentication required");
  const result = await getCompanyIntelligence(req.body.company as string);
  res.json(result);
});
