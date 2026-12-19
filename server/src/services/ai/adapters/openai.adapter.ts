import { HttpError } from "../../../utils/HttpError.js";
import { callOpenAiCompatibleChat, streamOpenAiCompatibleChat } from "../openaiCompatible.js";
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

const OPENAI_CHAT_ENDPOINT = "https://api.openai.com/v1/chat/completions";
const OPENAI_EMBED_ENDPOINT = "https://api.openai.com/v1/embeddings";

/**
 * Code-only paid adapter for OpenAI.
 * Disabled by default; only runs when a user or admin explicitly supplies their own key.
 */
export class OpenAiPaidAdapter implements AiProviderAdapter {
  readonly id = "openai" as const;
  readonly name = "OpenAI (Paid BYOK Only)";
  readonly docsUrl = "https://platform.openai.com/api-keys";
  readonly defaultFastModel = "gpt-4o-mini";
  readonly defaultStrongModel = "gpt-4o";
  readonly defaultEmbedModel = "text-embedding-3-small";
  readonly capabilities = {
    maxInputTokens: 128_000,
    supportsJSON: true,
    supportsStreaming: true,
    supportsEmbeddings: true,
    costTier: "paid" as const,
  };

  isConfigured(config?: ProviderCallConfig): boolean {
    // Paid adapter: never auto-enabled without an explicit user/admin-supplied key
    return Boolean(config?.apiKey?.trim());
  }

  private requireKey(config?: ProviderCallConfig): string {
    const key = config?.apiKey?.trim();
    if (!key) {
      throw new HttpError(503, "OpenAI is a paid BYOK adapter and is disabled until a key is added");
    }
    return key;
  }

  async generateText(req: AiTextRequest, config?: ProviderCallConfig): Promise<AiTextResponse> {
    const apiKey = this.requireKey(config);
    const started = Date.now();
    const model =
      config?.model ||
      (req.task === "classify" || req.task === "extract"
        ? this.defaultFastModel
        : this.defaultStrongModel);

    const res = await callOpenAiCompatibleChat({
      baseUrl: OPENAI_CHAT_ENDPOINT,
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
    const apiKey = this.requireKey(config);
    const model =
      config?.model ||
      (req.task === "classify" || req.task === "extract"
        ? this.defaultFastModel
        : this.defaultStrongModel);
    yield* streamOpenAiCompatibleChat({
      baseUrl: OPENAI_CHAT_ENDPOINT,
      apiKey,
      model,
      req,
      timeoutMs: config?.timeoutMs,
    });
  }

  async embed(texts: string[], config?: ProviderCallConfig): Promise<AiEmbedResponse> {
    const apiKey = this.requireKey(config);
    const started = Date.now();
    const model = config?.model || this.defaultEmbedModel;

    const res = await fetch(OPENAI_EMBED_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({ model, input: texts }),
      signal: AbortSignal.timeout(config?.timeoutMs ?? 20_000),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      throw new HttpError(
        res.status >= 500 ? 502 : res.status,
        `OpenAI embeddings HTTP ${res.status}: ${errText.slice(0, 180)}`
      );
    }

    const data = (await res.json()) as { data?: Array<{ embedding?: number[] }> };
    const vectors = (data.data ?? []).map((item) => item.embedding ?? []);
    return {
      vectors,
      providerId: this.id,
      model,
      dimension: vectors[0]?.length ?? 0,
      latencyMs: Date.now() - started,
    };
  }
}
