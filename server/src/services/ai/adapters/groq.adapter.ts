import { env } from "../../../config/env.js";
import { HttpError } from "../../../utils/HttpError.js";
import { callOpenAiCompatibleChat, streamOpenAiCompatibleChat } from "../openaiCompatible.js";
import {
  generateValidatedJson,
  type AiJsonRequest,
  type AiJsonResponse,
  type AiProviderAdapter,
  type AiTextRequest,
  type AiTextResponse,
  type ProviderCallConfig,
} from "../types.js";

const GROQ_ENDPOINT = "https://api.groq.com/openai/v1/chat/completions";

export class GroqAdapter implements AiProviderAdapter {
  readonly id = "groq" as const;
  readonly name = "Groq (Free Tier)";
  readonly docsUrl = "https://console.groq.com/keys";
  readonly defaultFastModel = "llama-3.1-8b-instant";
  readonly defaultStrongModel = "llama-3.3-70b-versatile";
  readonly capabilities = {
    maxInputTokens: 32_768,
    supportsJSON: true,
    supportsStreaming: true,
    supportsEmbeddings: false,
    costTier: "free" as const,
  };

  private resolveKey(config?: ProviderCallConfig): string | undefined {
    return config?.apiKey?.trim() || env.GROQ_API_KEY?.trim() || undefined;
  }

  isConfigured(config?: ProviderCallConfig): boolean {
    return Boolean(this.resolveKey(config));
  }

  private resolveModel(req: AiTextRequest, config?: ProviderCallConfig): string {
    if (config?.model) return config.model;
    return req.task === "classify" || req.task === "extract"
      ? this.defaultFastModel
      : this.defaultStrongModel;
  }

  async generateText(req: AiTextRequest, config?: ProviderCallConfig): Promise<AiTextResponse> {
    const apiKey = this.resolveKey(config);
    if (!apiKey) throw new HttpError(503, "Groq API key is not configured");
    const started = Date.now();
    const model = this.resolveModel(req, config);
    const res = await callOpenAiCompatibleChat({
      baseUrl: GROQ_ENDPOINT,
      apiKey,
      model,
      req,
      timeoutMs: config?.timeoutMs,
    });
    return {
      ...res,
      providerId: this.id,
      model,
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
    const apiKey = this.resolveKey(config);
    if (!apiKey) throw new HttpError(503, "Groq API key is not configured");
    const model = this.resolveModel(req, config);
    yield* streamOpenAiCompatibleChat({
      baseUrl: GROQ_ENDPOINT,
      apiKey,
      model,
      req,
      timeoutMs: config?.timeoutMs,
    });
  }
}
