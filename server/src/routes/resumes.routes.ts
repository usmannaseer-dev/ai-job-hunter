import { Router } from "express";
import { z } from "zod";
import * as resumesController from "../controllers/resumes.controller.js";
import { authenticate } from "../middlewares/auth.js";
import { validate } from "../middlewares/validate.js";
import { objectIdSchema } from "../utils/ssrf.js";

const createVersionSchema = z.object({
  label: z.string().trim().min(2).max(140),
  summary: z.string().trim().max(1500).optional(),
  bullets: z.array(z.string().trim().min(1).max(400)).max(20).optional(),
  skillsSnapshot: z.array(z.string().trim().min(1).max(60)).max(40).optional(),
  citations: z.array(z.string().trim().max(100)).max(30).optional(),
});

const router = Router();

router.use(authenticate);
router.get("/", resumesController.listResumeVersions);
router.post("/", validate({ body: createVersionSchema }), resumesController.createResumeVersion);
router.post(
  "/tailor/:jobId",
  validate({ params: z.object({ jobId: objectIdSchema }) }),
  resumesController.tailorAndSaveResumeVersion
);
router.delete(
  "/:id",
  validate({ params: z.object({ id: objectIdSchema }) }),
  resumesController.deleteResumeVersion
);

export default router;
