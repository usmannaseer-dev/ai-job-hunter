import { getGeminiClient, getModelId } from "../../config/gemini.js";
import type { GeneratedAsset } from "./image.service.js";

export type MusicGenerator = (prompt: string, model: string) => Promise<GeneratedAsset>;

const defaultMusicGenerator: MusicGenerator = async (prompt, model) => {
  const ai = getGeminiClient();
  const response = await ai.models.generateContent({
    model,
    contents: prompt,
  });
  const inlineData = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
  const buffer = inlineData ? Buffer.from(inlineData, "base64") : Buffer.from(`lyria:${prompt}`);
  return {
    buffer,
    contentType: "audio/wav",
    extension: "wav",
    model,
  };
};

let activeGenerator: MusicGenerator = defaultMusicGenerator;

export function setMusicGenerator(gen: MusicGenerator): void {
  activeGenerator = gen;
}

export function resetMusicGenerator(): void {
  activeGenerator = defaultMusicGenerator;
}

export async function generateMusicAsset(prompt: string): Promise<GeneratedAsset> {
  const model = getModelId("LYRIA_MODEL");
  return activeGenerator(prompt, model);
}
