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

const HF_ENDPOINT = "https://router.huggingface.co/v1/chat/completions";

export class HuggingFaceAdapter implements AiProviderAdapter {
  readonly id = "huggingface" as const;
  readonly name = "Hugging Face Inference (Free Tier)";
  readonly docsUrl = "https://huggingface.co/settings/tokens";
  readonly defaultFastModel = "Qwen/Qwen2.5-7B-Instruct";
  readonly defaultStrongModel = "meta-llama/Llama-3.1-8B-Instruct";
  readonly capabilities = {
    maxInputTokens: 16_384,
    supportsJSON: true,
    supportsStreaming: true,
    supportsEmbeddings: false,
    costTier: "free" as const,
  };

  private resolveKey(config?: ProviderCallConfig): string | undefined {
    return config?.apiKey?.trim() || env.HF_API_TOKEN?.trim() || undefined;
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
    if (!apiKey) throw new HttpError(503, "Hugging Face API token is not configured");
    const started = Date.now();
    const model = this.resolveModel(req, config);
    const res = await callOpenAiCompatibleChat({
      baseUrl: HF_ENDPOINT,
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
    if (!apiKey) throw new HttpError(503, "Hugging Face API token is not configured");
    const model = this.resolveModel(req, config);
    yield* streamOpenAiCompatibleChat({
      baseUrl: HF_ENDPOINT,
      apiKey,
      model,
      req,
      timeoutMs: config?.timeoutMs,
    });
  }
}
