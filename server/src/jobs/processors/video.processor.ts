import type { IMediaJob } from "../../models/MediaJob.js";
import { generateVideoAsset } from "../../services/gemini/video.service.js";
import { runMediaProcessor } from "./media.processor.js";

export async function processVideoJob(jobId: string): Promise<IMediaJob> {
  return runMediaProcessor(jobId, "video", generateVideoAsset);
}
