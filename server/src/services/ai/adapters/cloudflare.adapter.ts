import { env } from "../../../config/env.js";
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

export class CloudflareWorkersAiAdapter implements AiProviderAdapter {
  readonly id = "cloudflare" as const;
  readonly name = "Cloudflare Workers AI (Free Tier)";
  readonly docsUrl = "https://dash.cloudflare.com/profile/api-tokens";
  readonly defaultFastModel = "@cf/meta/llama-3.1-8b-instruct";
  readonly defaultStrongModel = "@cf/meta/llama-3.3-70b-instruct-fp8-fast";
  readonly capabilities = {
    maxInputTokens: 16_384,
    supportsJSON: true,
    supportsStreaming: true,
    supportsEmbeddings: false,
    costTier: "free" as const,
  };

  private resolveCredentials(config?: ProviderCallConfig): {
    accountId?: string;
    apiToken?: string;
  } {
    return {
      accountId: config?.accountId?.trim() || env.CLOUDFLARE_ACCOUNT_ID?.trim() || undefined,
      apiToken: config?.apiKey?.trim() || env.CLOUDFLARE_API_TOKEN?.trim() || undefined,
    };
  }

  isConfigured(config?: ProviderCallConfig): boolean {
    const { accountId, apiToken } = this.resolveCredentials(config);
    return Boolean(accountId && apiToken);
  }

  private resolveModel(req: AiTextRequest, config?: ProviderCallConfig): string {
    if (config?.model) return config.model;
    return req.task === "classify" || req.task === "extract"
      ? this.defaultFastModel
      : this.defaultStrongModel;
  }

  async generateText(req: AiTextRequest, config?: ProviderCallConfig): Promise<AiTextResponse> {
    const { accountId, apiToken } = this.resolveCredentials(config);
    if (!accountId || !apiToken) {
      throw new HttpError(503, "Cloudflare Workers AI credentials are not configured");
    }

    const started = Date.now();
    const model = this.resolveModel(req, config);
    const url = `https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(accountId)}/ai/run/${model}`;

    const messages = [
      ...(req.system ? [{ role: "system", content: req.system }] : []),
      ...(req.history ?? []),
      { role: "user", content: req.prompt },
    ];

    const res = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiToken}`,
      },
      body: JSON.stringify({
        messages,
        max_tokens: req.maxOutputTokens ?? 1024,
      }),
      signal: AbortSignal.timeout(config?.timeoutMs ?? 20_000),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      throw new HttpError(
        res.status >= 500 ? 502 : res.status,
        `Cloudflare AI HTTP ${res.status}: ${errText.slice(0, 180)}`
      );
    }

    const data = (await res.json()) as {
      result?: { response?: string };
    };

    return {
      text: data.result?.response ?? "",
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
    // Emit chunked output over REST response to keep serverless memory & timeout bounded
    const res = await this.generateText(req, config);
    const words = res.text.split(/(\s+)/);
    for (let i = 0; i < words.length; i += 6) {
      const chunk = words.slice(i, i + 6).join("");
      if (chunk) yield chunk;
    }
  }
}
