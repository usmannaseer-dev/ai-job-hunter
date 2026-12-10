import type { IMediaJob } from "../../models/MediaJob.js";
import { generateMusicAsset } from "../../services/gemini/music.service.js";
import { runMediaProcessor } from "./media.processor.js";

export async function processMusicJob(jobId: string): Promise<IMediaJob> {
  return runMediaProcessor(jobId, "music", generateMusicAsset);
}
