import { Router } from "express";
import multer from "multer";
import { z } from "zod";
import * as profileController from "../controllers/profile.controller.js";
import { authenticate } from "../middlewares/auth.js";
import { validate } from "../middlewares/validate.js";

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
});

const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  headline: z.string().trim().min(2).max(160).optional(),
  yearsExperience: z.number().int().min(0).max(50).optional(),
  skills: z.array(z.string().trim().min(1)).max(50).optional(),
  targetRoles: z.array(z.string().trim().min(1)).max(20).optional(),
  minSalaryUsd: z.number().min(0).max(1000000).optional(),
  remoteOnly: z.boolean().optional(),
  resumeText: z.string().max(30000).optional(),
  alertEmailEnabled: z.boolean().optional(),
  alertMinScore: z.number().int().min(0).max(100).optional(),
  geminiApiKey: z.string().trim().min(10).max(256).optional(),
  clearGeminiApiKey: z.boolean().optional(),
});

const router = Router();

router.use(authenticate);
router.get("/", profileController.getProfile);
router.patch("/", validate({ body: updateProfileSchema }), profileController.updateProfile);
router.post("/resume", upload.single("resume"), profileController.uploadResume);

export default router;
