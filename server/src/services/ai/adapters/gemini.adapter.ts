import { GoogleGenAI } from "@google/genai";
import { env } from "../../../config/env.js";
import { HttpError } from "../../../utils/HttpError.js";
import {
  generateValidatedJson,
  type AiEmbedResponse,
  type AiJsonRequest,
  type AiJsonResponse,
  type AiProviderAdapter,
  type AiTextRequest,
  type AiTextResponse,
  type ProviderCallConfig,
} from "../types.js";

function resolveGeminiKey(config?: ProviderCallConfig): string | undefined {
  return config?.apiKey?.trim() || env.GEMINI_API_KEY?.trim() || undefined;
}

export class GeminiAdapter implements AiProviderAdapter {
  readonly id = "gemini" as const;
  readonly name = "Google Gemini (AI Studio Free Tier)";
  readonly docsUrl = "https://aistudio.google.com/apikey";
  readonly defaultFastModel = env.GEMINI_FAST_MODEL || "gemini-2.0-flash-lite";
  readonly defaultStrongModel = env.GEMINI_TEXT_MODEL || "gemini-2.0-flash";
  readonly defaultEmbedModel = "text-embedding-004";
  readonly capabilities = {
    maxInputTokens: 128_000,
    supportsJSON: true,
    supportsStreaming: true,
    supportsEmbeddings: true,
    costTier: "free" as const,
  };

  isConfigured(config?: ProviderCallConfig): boolean {
    return Boolean(resolveGeminiKey(config));
  }

  private getClient(config?: ProviderCallConfig): GoogleGenAI {
    const apiKey = resolveGeminiKey(config);
    if (!apiKey) throw new HttpError(503, "Gemini API key is not configured");
    return new GoogleGenAI({ apiKey });
  }

  private resolveModel(req: AiTextRequest, config?: ProviderCallConfig): string {
    if (config?.model) return config.model;
    return req.task === "classify" || req.task === "extract"
      ? this.defaultFastModel
      : this.defaultStrongModel;
  }

  async generateText(req: AiTextRequest, config?: ProviderCallConfig): Promise<AiTextResponse> {
    const started = Date.now();
    const model = this.resolveModel(req, config);
    const ai = this.getClient(config);

    const contents = [
      ...(req.history ?? []).map((m) => ({
        role: m.role === "assistant" ? "model" : "user",
        parts: [{ text: m.content }],
      })),
      { role: "user", parts: [{ text: req.prompt }] },
    ];

    const res = await ai.models.generateContent({
      model,
      contents,
      config: req.system ? { systemInstruction: req.system } : undefined,
    });

    return {
      text: res.text ?? "",
      providerId: this.id,
      model,
      inputTokens: res.usageMetadata?.promptTokenCount,
      outputTokens: res.usageMetadata?.candidatesTokenCount,
      latencyMs: Date.now() - started,
    };
  }

  async generateJSON<T>(
    req: AiJsonRequest<T>,
    config?: ProviderCallConfig
  ): Promise<AiJsonResponse<T>> {
    return generateValidatedJson(this, req, config);
  }

  async *stream(req: AiTextRequest, config?: ProviderCallConfig): AsyncIterable<string> {
    const model = this.resolveModel(req, config);
    const ai = this.getClient(config);

    const contents = [
      ...(req.history ?? []).map((m) => ({
        role: m.role === "assistant" ? "model" : "user",
        parts: [{ text: m.content }],
      })),
      { role: "user", parts: [{ text: req.prompt }] },
    ];

    const stream = await ai.models.generateContentStream({
      model,
      contents,
      config: req.system ? { systemInstruction: req.system } : undefined,
    });

    for await (const chunk of stream) {
      if (chunk.text) yield chunk.text;
    }
  }

  async embed(texts: string[], config?: ProviderCallConfig): Promise<AiEmbedResponse> {
    const started = Date.now();
    const model = config?.model || this.defaultEmbedModel;
    const ai = this.getClient(config);

    const vectors: number[][] = [];
    for (const text of texts) {
      const res = await ai.models.embedContent({
        model,
        contents: text,
      });
      const values = res.embeddings?.[0]?.values ?? [];
      vectors.push(values);
    }

    return {
      vectors,
      providerId: this.id,
      model,
      dimension: vectors[0]?.length ?? 0,
      latencyMs: Date.now() - started,
    };
  }
}
