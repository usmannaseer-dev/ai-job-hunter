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

const careerDnaSchema = z.object({
  experience: z
    .array(
      z.object({
        company: z.string().trim().min(1).max(120),
        role: z.string().trim().min(1).max(120),
        period: z.string().trim().max(60).default(""),
        highlights: z.array(z.string().trim().min(1).max(300)).max(8).default([]),
      })
    )
    .max(15)
    .optional(),
  projects: z
    .array(
      z.object({
        name: z.string().trim().min(1).max(120),
        summary: z.string().trim().max(500).default(""),
        techStack: z.array(z.string().trim().min(1).max(50)).max(15).default([]),
        url: z.string().trim().url().max(300).optional().or(z.literal("")),
      })
    )
    .max(15)
    .optional(),
  achievements: z.array(z.string().trim().min(1).max(300)).max(20).optional(),
  education: z
    .array(
      z.object({
        institution: z.string().trim().min(1).max(160),
        degree: z.string().trim().min(1).max(160),
        year: z.string().trim().max(20).optional(),
      })
    )
    .max(8)
    .optional(),
  certifications: z.array(z.string().trim().min(1).max(160)).max(20).optional(),
  careerGoals: z.string().trim().max(1000).optional(),
  preferredRegions: z.array(z.enum(["Worldwide", "US", "EMEA", "APAC"])).max(4).optional(),
  workAuthorization: z.string().trim().max(200).optional(),
});

const router = Router();

router.use(authenticate);
router.get("/", profileController.getProfile);
router.patch("/", validate({ body: updateProfileSchema }), profileController.updateProfile);
router.get("/career-dna", profileController.getCareerDna);
router.patch(
  "/career-dna",
  validate({ body: careerDnaSchema }),
  profileController.updateCareerDna
);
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
