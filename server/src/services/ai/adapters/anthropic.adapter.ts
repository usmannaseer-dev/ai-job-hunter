import { HttpError } from "../../../utils/HttpError.js";
import {
  generateValidatedJson,
  type AiJsonRequest,
  type AiJsonResponse,
  type AiProviderAdapter,
  type AiTextRequest,
  type AiTextResponse,
  type ProviderCallConfig,
} from "../types.js";

const ANTHROPIC_ENDPOINT = "https://api.anthropic.com/v1/messages";
const ANTHROPIC_VERSION = "2023-06-01";

/**
 * Code-only paid adapter for Anthropic Claude.
 * Disabled by default; only runs when a user or admin explicitly supplies their own key.
 */
export class AnthropicPaidAdapter implements AiProviderAdapter {
  readonly id = "anthropic" as const;
  readonly name = "Anthropic Claude (Paid BYOK Only)";
  readonly docsUrl = "https://console.anthropic.com/settings/keys";
  readonly defaultFastModel = "claude-3-5-haiku-latest";
  readonly defaultStrongModel = "claude-3-5-sonnet-latest";
  readonly capabilities = {
    maxInputTokens: 180_000,
    supportsJSON: true,
    supportsStreaming: true,
    supportsEmbeddings: false,
    costTier: "paid" as const,
  };

  isConfigured(config?: ProviderCallConfig): boolean {
    return Boolean(config?.apiKey?.trim());
  }

  private requireKey(config?: ProviderCallConfig): string {
    const key = config?.apiKey?.trim();
    if (!key) {
      throw new HttpError(
        503,
        "Anthropic is a paid BYOK adapter and is disabled until a key is added"
      );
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

    const messages = [
      ...(req.history ?? [])
        .filter((m) => m.role === "user" || m.role === "assistant")
        .map((m) => ({ role: m.role, content: m.content })),
      { role: "user", content: req.prompt },
    ];

    const res = await fetch(ANTHROPIC_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": ANTHROPIC_VERSION,
      },
      body: JSON.stringify({
        model,
        max_tokens: req.maxOutputTokens ?? 1024,
        ...(req.system ? { system: req.system } : {}),
        messages,
      }),
      signal: AbortSignal.timeout(config?.timeoutMs ?? 20_000),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      throw new HttpError(
        res.status >= 500 ? 502 : res.status,
        `Anthropic HTTP ${res.status}: ${errText.slice(0, 180)}`
      );
    }

    const data = (await res.json()) as {
      content?: Array<{ type?: string; text?: string }>;
      usage?: { input_tokens?: number; output_tokens?: number };
    };
    const text = (data.content ?? [])
      .filter((c) => c.type === "text" && typeof c.text === "string")
      .map((c) => c.text)
      .join("");

    return {
      text,
      providerId: this.id,
      model,
      inputTokens: data.usage?.input_tokens,
      outputTokens: data.usage?.output_tokens,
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
    const res = await this.generateText(req, config);
    const words = res.text.split(/(\s+)/);
    for (let i = 0; i < words.length; i += 6) {
      const chunk = words.slice(i, i + 6).join("");
      if (chunk) yield chunk;
    }
  }
}
