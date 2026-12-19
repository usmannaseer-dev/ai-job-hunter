import { Router } from "express";
import { z } from "zod";
import * as aiFeaturesController from "../controllers/aiFeatures.controller.js";
import { authenticate } from "../middlewares/auth.js";
import { aiRateLimiter } from "../middlewares/rateLimit.js";
import { validate } from "../middlewares/validate.js";
import { objectIdSchema } from "../utils/ssrf.js";

const jobIdParamSchema = z.object({ jobId: objectIdSchema });

const router = Router();

router.use(authenticate, aiRateLimiter);
router.post(
  "/resume-diff/:jobId",
  validate({ params: jobIdParamSchema }),
  aiFeaturesController.resumeDiff
);

export default router;
