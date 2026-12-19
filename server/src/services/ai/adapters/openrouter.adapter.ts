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

const OPENROUTER_ENDPOINT = "https://openrouter.ai/api/v1/chat/completions";

export class OpenRouterFreeAdapter implements AiProviderAdapter {
  readonly id = "openrouter" as const;
  readonly name = "OpenRouter (Free Models Only)";
  readonly docsUrl = "https://openrouter.ai/keys";
  readonly defaultFastModel = "meta-llama/llama-3.2-3b-instruct:free";
  readonly defaultStrongModel = "meta-llama/llama-3.3-70b-instruct:free";
  readonly capabilities = {
    maxInputTokens: 32_768,
    supportsJSON: true,
    supportsStreaming: true,
    supportsEmbeddings: false,
    costTier: "free" as const,
  };

  private resolveKey(config?: ProviderCallConfig): string | undefined {
    return config?.apiKey?.trim() || env.OPENROUTER_API_KEY?.trim() || undefined;
  }

  isConfigured(config?: ProviderCallConfig): boolean {
    return Boolean(this.resolveKey(config));
  }

  private resolveModel(req: AiTextRequest, config?: ProviderCallConfig): string {
    const chosen =
      config?.model ||
      (req.task === "classify" || req.task === "extract"
        ? this.defaultFastModel
        : this.defaultStrongModel);
    // Enforce free-tagged models only per docs/AI_ARCHITECTURE.md
    if (!chosen.endsWith(":free")) {
      throw new HttpError(400, "OpenRouter adapter only permits ':free' tagged models");
    }
    return chosen;
  }

  private extraHeaders(): Record<string, string> {
    return {
      "HTTP-Referer": env.CLIENT_URL,
      "X-Title": "AI Job Hunter",
    };
  }

  async generateText(req: AiTextRequest, config?: ProviderCallConfig): Promise<AiTextResponse> {
    const apiKey = this.resolveKey(config);
    if (!apiKey) throw new HttpError(503, "OpenRouter API key is not configured");
    const started = Date.now();
    const model = this.resolveModel(req, config);
    const res = await callOpenAiCompatibleChat({
      baseUrl: OPENROUTER_ENDPOINT,
      apiKey,
      model,
      req,
      extraHeaders: this.extraHeaders(),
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
    if (!apiKey) throw new HttpError(503, "OpenRouter API key is not configured");
    const model = this.resolveModel(req, config);
    yield* streamOpenAiCompatibleChat({
      baseUrl: OPENROUTER_ENDPOINT,
      apiKey,
      model,
      req,
      extraHeaders: this.extraHeaders(),
      timeoutMs: config?.timeoutMs,
    });
  }
}
