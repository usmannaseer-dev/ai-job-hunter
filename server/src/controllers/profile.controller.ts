import type { Request, Response } from "express";
import { encryptApiKey } from "../services/aiQuota.service.js";
import { extractAuditContext, recordAuditEvent } from "../services/audit.service.js";
import { deleteUserCvVectors, indexUserCv } from "../services/rag/indexer.js";
import { parseResumeBuffer, sanitizeResumeFileName } from "../services/resume.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { HttpError } from "../utils/HttpError.js";
import { encryptSecretKey, maskApiKey } from "../utils/keyCrypto.js";
import { getParamString } from "../utils/params.js";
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
    "aiExternalConsent",
    "localOnlyAiMode",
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
  if (!file) throw new HttpError(400, "Resume file (PDF, DOCX, or TXT) is required");

  const safeName = sanitizeResumeFileName(file.originalname);
  const { text, extractedSkills } = await parseResumeBuffer(file.buffer, file.mimetype, safeName);
  req.user.resumeText = text;
  req.user.resumeFileName = safeName;
  if (extractedSkills.length > 0) {
    req.user.skills = Array.from(new Set([...req.user.skills, ...extractedSkills]));
  }
  await req.user.save();

  await indexUserCv(String(req.user._id), text, safeName, {
    localOnly: Boolean(req.user.localOnlyAiMode),
  }).catch(() => {
    // fail-soft so resume upload never breaks if vector indexing fails
  });

  res.json({
    user: toUserView(req.user),
    extractedSkills,
  });
});

export const deleteResume = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw new HttpError(401, "Authentication required");
  req.user.resumeText = "";
  req.user.resumeFileName = undefined;
  await Promise.all([req.user.save(), deleteUserCvVectors(String(req.user._id))]);

  await recordAuditEvent({
    userId: String(req.user._id),
    action: "profile.cv.deleted",
    context: extractAuditContext(req),
  });

  res.json({ user: toUserView(req.user) });
});

export const savePersonalAiKey = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw new HttpError(401, "Authentication required");
  const providerId = getParamString(req, "providerId");
  const rawKey = (req.body.apiKey as string).trim();
  const encryptedKey = encryptSecretKey(rawKey);
  const keyMask = maskApiKey(rawKey);

  const list = req.user.personalAiKeys ?? [];
  const idx = list.findIndex((k) => k.providerId === providerId);
  if (idx >= 0) {
    list[idx] = { providerId, encryptedKey, keyMask, updatedAt: new Date() };
  } else {
    list.push({ providerId, encryptedKey, keyMask, updatedAt: new Date() });
  }
  req.user.personalAiKeys = list;
  await req.user.save();

  await recordAuditEvent({
    userId: String(req.user._id),
    action: "profile.byok.updated",
    context: extractAuditContext(req),
    metadata: { providerId },
  });

  res.json({ user: toUserView(req.user) });
});

export const deletePersonalAiKey = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw new HttpError(401, "Authentication required");
  const providerId = getParamString(req, "providerId");
  req.user.personalAiKeys = (req.user.personalAiKeys ?? []).filter(
    (k) => k.providerId !== providerId
  );
  if (providerId === "gemini") {
    req.user.encryptedGeminiApiKey = undefined;
  }
  await req.user.save();

  await recordAuditEvent({
    userId: String(req.user._id),
    action: "profile.byok.cleared",
    context: extractAuditContext(req),
    metadata: { providerId },
  });

  res.json({ user: toUserView(req.user) });
});


function buildCareerDnaPayload(user: NonNullable<Request["user"]>) {
  const dna = user.careerDna ?? {
    experience: [],
    projects: [],
    achievements: [],
    education: [],
    certifications: [],
    careerGoals: "",
    preferredRegions: ["Worldwide"],
    workAuthorization: "",
  };

  const checks = [
    { label: "Skills", done: (user.skills?.length ?? 0) >= 3 },
    { label: "Resume Uploaded", done: Boolean(user.resumeText && user.resumeText.length > 50) },
    { label: "Verified Experience", done: (dna.experience?.length ?? 0) > 0 },
    { label: "Key Projects", done: (dna.projects?.length ?? 0) > 0 },
    { label: "Achievements", done: (dna.achievements?.length ?? 0) > 0 },
    { label: "Education or Certifications", done: (dna.education?.length ?? 0) + (dna.certifications?.length ?? 0) > 0 },
    { label: "Career Goals", done: Boolean(dna.careerGoals && dna.careerGoals.trim().length > 10) },
  ];
  const doneCount = checks.filter((c) => c.done).length;
  const completenessScore = Math.round((doneCount / checks.length) * 100);
  const missingSections = checks.filter((c) => !c.done).map((c) => c.label);

  return {
    careerDna: {
      experience: dna.experience ?? [],
      projects: dna.projects ?? [],
      achievements: dna.achievements ?? [],
      education: dna.education ?? [],
      certifications: dna.certifications ?? [],
      careerGoals: dna.careerGoals ?? "",
      preferredRegions: dna.preferredRegions?.length ? dna.preferredRegions : ["Worldwide"],
      workAuthorization: dna.workAuthorization ?? "",
    },
    completenessScore,
    missingSections,
  };
}

export const getCareerDna = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw new HttpError(401, "Authentication required");
  res.json(buildCareerDnaPayload(req.user));
});

export const updateCareerDna = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw new HttpError(401, "Authentication required");
  const current = buildCareerDnaPayload(req.user).careerDna;
  req.user.careerDna = {
    experience: req.body.experience ?? current.experience,
    projects: req.body.projects ?? current.projects,
    achievements: req.body.achievements ?? current.achievements,
    education: req.body.education ?? current.education,
    certifications: req.body.certifications ?? current.certifications,
    careerGoals: req.body.careerGoals ?? current.careerGoals,
    preferredRegions: req.body.preferredRegions ?? current.preferredRegions,
    workAuthorization: req.body.workAuthorization ?? current.workAuthorization,
  };
  await req.user.save();
  res.json(buildCareerDnaPayload(req.user));
});
