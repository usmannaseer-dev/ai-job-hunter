import type { AiProviderAdapter, AiProviderId } from "../types.js";
import { AnthropicPaidAdapter } from "./anthropic.adapter.js";
import { CloudflareWorkersAiAdapter } from "./cloudflare.adapter.js";
import { GeminiAdapter } from "./gemini.adapter.js";
import { GroqAdapter } from "./groq.adapter.js";
import { HuggingFaceAdapter } from "./huggingface.adapter.js";
import { OpenAiPaidAdapter } from "./openai.adapter.js";
import { OpenRouterFreeAdapter } from "./openrouter.adapter.js";
import { RuleBasedLocalAdapter } from "./ruleBased.adapter.js";

export const freeAdapters: Record<
  Exclude<AiProviderId, "openai" | "anthropic">,
  AiProviderAdapter
> = {
  gemini: new GeminiAdapter(),
  groq: new GroqAdapter(),
  openrouter: new OpenRouterFreeAdapter(),
  cloudflare: new CloudflareWorkersAiAdapter(),
  huggingface: new HuggingFaceAdapter(),
  "local-rule": new RuleBasedLocalAdapter(),
};

export const paidAdapters: Record<"openai" | "anthropic", AiProviderAdapter> = {
  openai: new OpenAiPaidAdapter(),
  anthropic: new AnthropicPaidAdapter(),
};

export const allAdapters: Record<AiProviderId, AiProviderAdapter> = {
  ...freeAdapters,
  ...paidAdapters,
};

export function getFreeAdapter(
  id: Exclude<AiProviderId, "openai" | "anthropic">
): AiProviderAdapter {
  return freeAdapters[id];
}

export function listFreeAdapters(): AiProviderAdapter[] {
  return Object.values(freeAdapters);
}

export function listAllAdapters(): AiProviderAdapter[] {
  return Object.values(allAdapters);
}
