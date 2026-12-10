import type { IMediaJob } from "../models/MediaJob.js";

export function toMediaJobView(job: IMediaJob) {
  return {
    id: String(job._id),
    userId: String(job.userId),
    type: job.type,
    prompt: job.prompt,
    status: job.status,
    model: job.modelName,
    outputUrl: job.outputUrl,
    costCredits: job.costCredits,
    error: job.error,
    createdAt: job.createdAt,
    updatedAt: job.updatedAt,
  };
}
