import type { Request, Response } from "express";
import { encryptApiKey } from "../services/aiQuota.service.js";
import { extractAuditContext, recordAuditEvent } from "../services/audit.service.js";
import { parseResumeBuffer } from "../services/resume.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { HttpError } from "../utils/HttpError.js";
import { toUserView } from "../views/user.view.js";

export const getProfile = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw new HttpError(401, "Authentication required");
  res.json({ user: toUserView(req.user) });
});

export const updateProfile = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw new HttpError(401, "Authentication required");
  const fields = [
    "name",
    "headline",
    "yearsExperience",
    "skills",
    "targetRoles",
    "minSalaryUsd",
    "remoteOnly",
    "resumeText",
    "alertEmailEnabled",
    "alertMinScore",
  ] as const;

  for (const field of fields) {
    if (req.body[field] !== undefined) {
      // Safe indexed assignment onto validated Mongoose document fields
      (req.user as unknown as Record<string, unknown>)[field] = req.body[field];
    }
  }

  if (req.body.clearGeminiApiKey === true) {
    req.user.encryptedGeminiApiKey = undefined;
    await recordAuditEvent({
      userId: String(req.user._id),
      action: "profile.byok.cleared",
      context: extractAuditContext(req),
    });
  } else if (typeof req.body.geminiApiKey === "string" && req.body.geminiApiKey.trim().length > 0) {
    req.user.encryptedGeminiApiKey = encryptApiKey(req.body.geminiApiKey.trim());
    await recordAuditEvent({
      userId: String(req.user._id),
      action: "profile.byok.updated",
      context: extractAuditContext(req),
    });
  }

  await req.user.save();
  res.json({ user: toUserView(req.user) });
});

export const uploadResume = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw new HttpError(401, "Authentication required");
  const file = req.file;
  if (!file) throw new HttpError(400, "Resume file (PDF or TXT) is required");

  const { text, extractedSkills } = await parseResumeBuffer(file.buffer, file.mimetype);
  req.user.resumeText = text;
  req.user.resumeFileName = file.originalname;
  if (extractedSkills.length > 0) {
    req.user.skills = Array.from(new Set([...req.user.skills, ...extractedSkills]));
  }
  await req.user.save();

  res.json({
    user: toUserView(req.user),
    extractedSkills,
  });
});
