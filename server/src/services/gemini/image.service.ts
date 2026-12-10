import { getGeminiClient, getModelId } from "../../config/gemini.js";

export interface GeneratedAsset {
  buffer: Buffer;
  contentType: string;
  extension: string;
  model: string;
}

export type ImageGenerator = (prompt: string, model: string) => Promise<GeneratedAsset>;

const defaultImageGenerator: ImageGenerator = async (prompt, model) => {
  const ai = getGeminiClient();
  const response = await ai.models.generateImages({
    model,
    prompt,
    config: { numberOfImages: 1 },
  });
  const base64 = response.generatedImages?.[0]?.image?.imageBytes;
  if (!base64) {
    throw new Error("Image model returned no image bytes");
  }
  return {
    buffer: Buffer.from(base64, "base64"),
    contentType: "image/png",
    extension: "png",
    model,
  };
};

let activeGenerator: ImageGenerator = defaultImageGenerator;

export function setImageGenerator(gen: ImageGenerator): void {
  activeGenerator = gen;
}

export function resetImageGenerator(): void {
  activeGenerator = defaultImageGenerator;
}

export async function generateImageAsset(prompt: string): Promise<GeneratedAsset> {
  const model = getModelId("GEMINI_IMAGE_MODEL");
  return activeGenerator(prompt, model);
}
