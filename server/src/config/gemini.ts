import { GoogleGenAI } from "@google/genai";
import { env } from "./env.js";
import { HttpError } from "../utils/HttpError.js";

export type ModelEnvKey =
  | "GEMINI_TEXT_MODEL"
  | "GEMINI_AGENT_MODEL"
  | "GEMINI_IMAGE_MODEL"
  | "VEO_MODEL"
  | "LYRIA_MODEL";

let cachedClient: GoogleGenAI | null = null;

export function getGeminiClient(): GoogleGenAI {
  if (!env.GEMINI_API_KEY) {
    throw new HttpError(503, "GEMINI_API_KEY is not configured");
  }
  if (!cachedClient) {
    cachedClient = new GoogleGenAI({ apiKey: env.GEMINI_API_KEY });
  }
  return cachedClient;
}

export function getModelId(key: ModelEnvKey): string {
  const modelId = env[key];
  if (!modelId) {
    throw new HttpError(503, `Model environment variable ${key} is not configured`);
  }
  return modelId;
}
