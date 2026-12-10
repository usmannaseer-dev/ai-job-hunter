import type { Request, Response } from "express";
import { getModelId, type ModelEnvKey } from "../config/gemini.js";
import { OPERATION_COSTS } from "../config/pricing.js";
import { enqueueJob, type QueueName } from "../jobs/queues.js";
import { MediaJob, type MediaType } from "../models/MediaJob.js";
import { consumeCredits } from "../services/credit.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { HttpError } from "../utils/HttpError.js";
import { getParamString } from "../utils/params.js";
import { toMediaJobView } from "../views/media.view.js";

const MEDIA_CONFIG: Record<MediaType, { modelKey: ModelEnvKey; queue: QueueName }> = {
  image: { modelKey: "GEMINI_IMAGE_MODEL", queue: "media-image" },
  video: { modelKey: "VEO_MODEL", queue: "media-video" },
  music: { modelKey: "LYRIA_MODEL", queue: "media-music" },
};

async function createMediaRequest(req: Request, res: Response, type: MediaType): Promise<void> {
  if (!req.user) throw new HttpError(401, "Authentication required");
  const userId = String(req.user._id);
  const { modelKey, queue } = MEDIA_CONFIG[type];
  const modelName = getModelId(modelKey);
  const costCredits = OPERATION_COSTS[type].credits;

  const job = await MediaJob.create({
    userId,
    type,
    prompt: req.body.prompt,
    status: "queued",
    modelName,
    costCredits,
  });

  await consumeCredits({
    userId,
    amount: costCredits,
    reason: `media:${type}`,
    referenceId: String(job._id),
    idempotencyKey: `media:${String(job._id)}`,
  });

  await enqueueJob(queue, { jobId: String(job._id), userId });

  res.status(202).json({ job: toMediaJobView(job) });
}

export const createImage = asyncHandler(async (req, res) => createMediaRequest(req, res, "image"));
export const createVideo = asyncHandler(async (req, res) => createMediaRequest(req, res, "video"));
export const createMusic = asyncHandler(async (req, res) => createMediaRequest(req, res, "music"));

export const list = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw new HttpError(401, "Authentication required");
  const jobs = await MediaJob.find({ userId: req.user._id }).sort({ createdAt: -1 }).limit(50);
  res.json({ jobs: jobs.map(toMediaJobView) });
});

export const getOne = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw new HttpError(401, "Authentication required");
  const job = await MediaJob.findOne({ _id: getParamString(req), userId: req.user._id });
  if (!job) throw new HttpError(404, "Media job not found");
  res.json({ job: toMediaJobView(job) });
});
