import { Router } from "express";
import { z } from "zod";
import * as aiFeaturesController from "../controllers/aiFeatures.controller.js";
import { authenticate } from "../middlewares/auth.js";
import { aiRateLimiter } from "../middlewares/rateLimit.js";
import { validate } from "../middlewares/validate.js";
import { objectIdSchema } from "../utils/ssrf.js";

const jobIdParamSchema = z.object({ jobId: objectIdSchema });

const atsGapSchema = z.object({
  jobTitle: z.string().trim().max(160).optional(),
  jobDescription: z.string().trim().min(20).max(12_000),
});

const coverLetterSchema = z.object({
  jobTitle: z.string().trim().min(2).max(160),
  company: z.string().trim().min(1).max(120),
  jobDescription: z.string().trim().min(20).max(12_000),
  kind: z.enum(["cover_letter", "follow_up"]).default("cover_letter"),
  tone: z.enum(["concise", "warm", "technical"]).optional(),
});

const jdAnalyzeSchema = z.object({
  jobTitle: z.string().trim().min(2).max(160),
  company: z.string().trim().min(1).max(120),
  description: z.string().trim().min(20).max(12_000),
});

const mockInterviewSchema = z.object({
  question: z.string().trim().min(5).max(1000),
  answer: z.string().trim().min(5).max(6000),
  roleTitle: z.string().trim().max(160).optional(),
});

const roadmapSchema = z.object({
  targetSkills: z.array(z.string().trim().min(1).max(60)).min(1).max(15),
  weeklyHours: z.number().int().min(2).max(40).optional(),
});

const companyIntelSchema = z.object({
  company: z.string().trim().min(2).max(120),
});

const router = Router();

router.use(authenticate);
router.get("/analytics", aiFeaturesController.applicationAnalytics);
router.post(
  "/resume-diff/:jobId",
  aiRateLimiter,
  validate({ params: jobIdParamSchema }),
  aiFeaturesController.resumeDiff
);
router.post(
  "/ats-gap",
  aiRateLimiter,
  validate({ body: atsGapSchema }),
  aiFeaturesController.atsGap
);
router.post(
  "/cover-letter",
  aiRateLimiter,
  validate({ body: coverLetterSchema }),
  aiFeaturesController.coverLetter
);
router.post(
  "/jd-analyze",
  aiRateLimiter,
  validate({ body: jdAnalyzeSchema }),
  aiFeaturesController.jdAnalyze
);
router.post(
  "/mock-interview",
  aiRateLimiter,
  validate({ body: mockInterviewSchema }),
  aiFeaturesController.mockInterview
);
router.post(
  "/skill-roadmap",
  aiRateLimiter,
  validate({ body: roadmapSchema }),
  aiFeaturesController.skillRoadmap
);
router.post(
  "/company-intel",
  aiRateLimiter,
  validate({ body: companyIntelSchema }),
  aiFeaturesController.companyIntel
);

export default router;
