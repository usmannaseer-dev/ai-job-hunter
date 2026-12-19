import { Router } from "express";
import { z } from "zod";
import * as trackerController from "../controllers/tracker.controller.js";
import { authenticate } from "../middlewares/auth.js";
import { validate } from "../middlewares/validate.js";
import { objectIdSchema } from "../utils/ssrf.js";

const statusEnum = z.enum(["saved", "applied", "screening", "interview", "offer", "rejected"]);

const idParamSchema = z.object({ id: objectIdSchema });

const createSchema = z.object({
  jobId: objectIdSchema,
  status: statusEnum.optional(),
  notes: z.string().max(4000).optional(),
  coverLetter: z.string().max(8000).optional(),
});

const updateSchema = z.object({
  status: statusEnum.optional(),
  notes: z.string().max(4000).optional(),
  coverLetter: z.string().max(8000).optional(),
  nextFollowUpAt: z.string().nullable().optional(),
});

const router = Router();

router.use(authenticate);
router.get("/", trackerController.listApplications);
router.post("/", validate({ body: createSchema }), trackerController.createApplication);
router.patch(
  "/:id",
  validate({ params: idParamSchema, body: updateSchema }),
  trackerController.updateApplication
);
router.delete("/:id", validate({ params: idParamSchema }), trackerController.deleteApplication);

export default router;
