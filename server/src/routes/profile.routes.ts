import { Router } from "express";
import multer from "multer";
import { z } from "zod";
import * as profileController from "../controllers/profile.controller.js";
import { authenticate } from "../middlewares/auth.js";
import { validate } from "../middlewares/validate.js";

import { HttpError } from "../utils/HttpError.js";

const ALLOWED_RESUME_MIMES = new Set([
  "application/pdf",
  "text/plain",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
]);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter(_req, file, callback) {
    const ext = file.originalname.toLowerCase();
    const okMime = ALLOWED_RESUME_MIMES.has(file.mimetype);
    const okExt = ext.endsWith(".pdf") || ext.endsWith(".docx") || ext.endsWith(".txt");
    if (okMime || okExt) {
      callback(null, true);
      return;
    }
    callback(new HttpError(400, "Only PDF, DOCX, or plain text (.txt) resume files are allowed"));
  },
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
  aiExternalConsent: z.boolean().optional(),
  localOnlyAiMode: z.boolean().optional(),
  geminiApiKey: z.string().trim().min(10).max(256).optional(),
  clearGeminiApiKey: z.boolean().optional(),
});

const personalKeyParamSchema = z.object({
  providerId: z.enum(["gemini", "groq", "openrouter", "cloudflare", "huggingface", "openai", "anthropic"]),
});

const personalKeyBodySchema = z.object({
  apiKey: z.string().trim().min(8).max(256),
});

const router = Router();

router.use(authenticate);
router.get("/", profileController.getProfile);
router.patch("/", validate({ body: updateProfileSchema }), profileController.updateProfile);
router.put(
  "/ai-keys/:providerId",
  validate({ params: personalKeyParamSchema, body: personalKeyBodySchema }),
  profileController.savePersonalAiKey
);
router.delete(
  "/ai-keys/:providerId",
  validate({ params: personalKeyParamSchema }),
  profileController.deletePersonalAiKey
);
router.post("/resume", upload.single("resume"), profileController.uploadResume);
router.delete("/resume", profileController.deleteResume);

export default router;
