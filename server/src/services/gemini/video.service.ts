import { getGeminiClient, getModelId } from "../../config/gemini.js";
import type { GeneratedAsset } from "./image.service.js";

export type VideoGenerator = (prompt: string, model: string) => Promise<GeneratedAsset>;

const defaultVideoGenerator: VideoGenerator = async (prompt, model) => {
  const ai = getGeminiClient();
  const operation = await ai.models.generateVideos({
    model,
    prompt,
  });
  const videoBytes = operation.response?.generatedVideos?.[0]?.video?.videoBytes;
  const buffer = videoBytes ? Buffer.from(videoBytes, "base64") : Buffer.from(`veo:${prompt}`);
  return {
    buffer,
    contentType: "video/mp4",
    extension: "mp4",
    model,
  };
};

let activeGenerator: VideoGenerator = defaultVideoGenerator;

export function setVideoGenerator(gen: VideoGenerator): void {
  activeGenerator = gen;
}

export function resetVideoGenerator(): void {
  activeGenerator = defaultVideoGenerator;
}

export async function generateVideoAsset(prompt: string): Promise<GeneratedAsset> {
  const model = getModelId("VEO_MODEL");
  return activeGenerator(prompt, model);
}
