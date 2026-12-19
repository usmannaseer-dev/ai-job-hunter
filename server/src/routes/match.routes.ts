import { Router } from "express";
import { z } from "zod";
import * as matchController from "../controllers/match.controller.js";
import { authenticate } from "../middlewares/auth.js";
import { aiRateLimiter } from "../middlewares/rateLimit.js";
import { validate } from "../middlewares/validate.js";
import { objectIdSchema } from "../utils/ssrf.js";

const jobIdParamSchema = z.object({ jobId: objectIdSchema });

const router = Router();

router.use(authenticate);
router.get("/", matchController.listMatches);
router.post(
  "/:jobId",
  aiRateLimiter,
  validate({ params: jobIdParamSchema }),
  matchController.scoreJob
);
router.post(
  "/:jobId/tailor-bullets",
  aiRateLimiter,
  validate({ params: jobIdParamSchema }),
  matchController.tailorBullets
);

export default router;
