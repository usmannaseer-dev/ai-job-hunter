import type { Request, Response } from "express";
import { Job } from "../models/Job.js";
import { ResumeVersion } from "../models/ResumeVersion.js";
import { generateGroundedResumeDiff } from "../services/aiFeatures.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { HttpError } from "../utils/HttpError.js";
import { getParamString } from "../utils/params.js";

const MAX_VERSIONS_PER_USER = 25;

function toVersionView(v: {
  _id: unknown;
  label: string;
  jobId?: unknown;
  jobTitle?: string;
  company?: string;
  summary: string;
  bullets: string[];
  skillsSnapshot: string[];
  citations: string[];
  createdAt: Date;
}) {
  return {
    id: String(v._id),
    label: v.label,
    jobId: v.jobId ? String(v.jobId) : null,
    jobTitle: v.jobTitle ?? null,
    company: v.company ?? null,
    summary: v.summary,
    bullets: v.bullets,
    skillsSnapshot: v.skillsSnapshot,
    citations: v.citations,
    createdAt: v.createdAt,
  };
}

export const listResumeVersions = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw new HttpError(401, "Authentication required");
  const versions = await ResumeVersion.find({ userId: req.user._id })
    .sort({ createdAt: -1 })
    .limit(MAX_VERSIONS_PER_USER)
    .lean();

  res.json({ versions: versions.map(toVersionView) });
});

export const createResumeVersion = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw new HttpError(401, "Authentication required");

  const count = await ResumeVersion.countDocuments({ userId: req.user._id });
  if (count >= MAX_VERSIONS_PER_USER) {
    throw new HttpError(
      400,
      `Maximum ${MAX_VERSIONS_PER_USER} saved resume versions reached. Delete an older version first.`
    );
  }

  const version = await ResumeVersion.create({
    userId: req.user._id,
    label: req.body.label,
    summary: req.body.summary ?? req.user.headline,
    bullets: req.body.bullets ?? [],
    skillsSnapshot: req.body.skillsSnapshot ?? req.user.skills ?? [],
    citations: req.body.citations ?? [],
  });

  res.status(201).json({ version: toVersionView(version) });
});

export const tailorAndSaveResumeVersion = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw new HttpError(401, "Authentication required");
  const jobId = getParamString(req, "jobId");
  const job = await Job.findById(jobId);
  if (!job) throw new HttpError(404, "Job not found");

  const count = await ResumeVersion.countDocuments({ userId: req.user._id });
  if (count >= MAX_VERSIONS_PER_USER) {
    throw new HttpError(
      400,
      `Maximum ${MAX_VERSIONS_PER_USER} saved resume versions reached. Delete an older version first.`
    );
  }

  const diff = await generateGroundedResumeDiff(req.user, jobId);
  const version = await ResumeVersion.create({
    userId: req.user._id,
    label: `${job.title} @ ${job.company}`,
    jobId: job._id,
    jobTitle: job.title,
    company: job.company,
    summary: `Tailored for ${job.title} at ${job.company} (${diff.providerId})`,
    bullets: diff.diffs.map((d) => d.tailored),
    skillsSnapshot: req.user.skills ?? [],
    citations: Array.from(
      new Set(
        diff.diffs
          .map((d) => d.citationChunkId)
          .filter((id): id is string => Boolean(id))
      )
    ),
  });

  res.status(201).json({ version: toVersionView(version), diff });
});

export const deleteResumeVersion = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw new HttpError(401, "Authentication required");
  const deleted = await ResumeVersion.findOneAndDelete({
    _id: getParamString(req),
    userId: req.user._id,
  });
  if (!deleted) throw new HttpError(404, "Resume version not found");
  res.json({ ok: true });
});
