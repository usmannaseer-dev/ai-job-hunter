import { Router } from "express";
import { z } from "zod";
import * as jobsController from "../controllers/jobs.controller.js";
import { authenticate } from "../middlewares/auth.js";
import { scanRateLimiter } from "../middlewares/rateLimit.js";
import { validate } from "../middlewares/validate.js";
import { objectIdSchema } from "../utils/ssrf.js";

const importUrlSchema = z.object({
  url: z.string().trim().url("Valid public job URL is required").max(2048),
  autoScore: z.boolean().optional(),
});

const listJobsQuerySchema = z.object({
  q: z.string().trim().max(100).optional(),
  source: z
    .enum([
      "remotive",
      "remoteok",
      "weworkremotely",
      "arbeitnow",
      "jobicy",
      "himalayas",
      "themuse",
      "imported",
      "",
    ])
    .optional(),
  tag: z.string().trim().max(50).optional(),
  remoteRegion: z.enum(["Worldwide", "US", "EMEA", "APAC", ""]).optional(),
  remote: z.enum(["true", "false", ""]).optional(),
  postedWithin: z.enum(["24h", "7d", "14d", "30d", ""]).optional(),
  minSalary: z.coerce.number().min(0).max(2_000_000).optional(),
  page: z.coerce.number().int().min(1).max(1000).optional(),
  limit: z.coerce.number().int().min(1).max(50).optional(),
});

const idParamSchema = z.object({ id: objectIdSchema });
const semanticQuerySchema = z.object({
  q: z.string().trim().min(2).max(200),
  limit: z.coerce.number().int().min(1).max(25).optional(),
});

const router = Router();

router.get("/insights", jobsController.getInsights);
router.get("/recommendations", authenticate, jobsController.listRecommendations);
router.get(
  "/semantic-search",
  authenticate,
  validate({ query: semanticQuerySchema }),
  jobsController.semanticSearch
);
router.get("/", authenticate, validate({ query: listJobsQuerySchema }), jobsController.listJobs);
router.post(
  "/import-url",
  authenticate,
  scanRateLimiter,
  validate({ body: importUrlSchema }),
  jobsController.importUrl
);
router.get(
  "/:id/similar",
  authenticate,
  validate({ params: idParamSchema }),
  jobsController.getSimilarJobs
);
router.get("/:id", authenticate, validate({ params: idParamSchema }), jobsController.getJob);

export default router;
