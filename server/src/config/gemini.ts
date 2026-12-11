import { GoogleGenAI } from "@google/genai";
import { env } from "./env.js";
import { HttpError } from "../utils/HttpError.js";

export type GeminiModelKey = "GEMINI_TEXT_MODEL" | "GEMINI_FAST_MODEL";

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

export function getModelId(key: GeminiModelKey): string {
  const value = env[key];
  if (!value) {
    throw new HttpError(503, `Model environment variable ${key} is not configured`);
  }
  return value;
}
