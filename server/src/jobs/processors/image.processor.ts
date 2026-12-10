import type { IMediaJob } from "../../models/MediaJob.js";
import { generateImageAsset } from "../../services/gemini/image.service.js";
import { runMediaProcessor } from "./media.processor.js";

export async function processImageJob(jobId: string): Promise<IMediaJob> {
  return runMediaProcessor(jobId, "image", generateImageAsset);
}
