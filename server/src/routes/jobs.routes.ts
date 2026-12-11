import { Router } from "express";
import { z } from "zod";
import * as jobsController from "../controllers/jobs.controller.js";
import { authenticate } from "../middlewares/auth.js";
import { validate } from "../middlewares/validate.js";

const importUrlSchema = z.object({
  url: z.string().url("Valid public job URL is required"),
  autoScore: z.boolean().optional(),
});

const router = Router();

router.get("/insights", jobsController.getInsights);
router.get("/", authenticate, jobsController.listJobs);
router.post(
  "/import-url",
  authenticate,
  validate({ body: importUrlSchema }),
  jobsController.importUrl
);
router.get("/:id", authenticate, jobsController.getJob);

export default router;
