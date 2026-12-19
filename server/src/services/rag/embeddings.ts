import crypto from "node:crypto";
import { env } from "../../config/env.js";
import { HttpError } from "../../utils/HttpError.js";
import { GeminiAdapter } from "../ai/adapters/gemini.adapter.js";
import { OpenAiPaidAdapter } from "../ai/adapters/openai.adapter.js";

export type EmbeddingProviderId =
  | "local-transformers"
  | "gemini-embed"
  | "openai-embed"
  | "cohere-embed"
  | "voyage-embed";

export interface EmbeddingCallConfig {
  apiKey?: string;
  modelId?: string;
  timeoutMs?: number;
}

export interface EmbeddingResult {
  vectors: number[][];
  providerId: EmbeddingProviderId;
  modelId: string;
  dimension: number;
  latencyMs: number;
}

export interface EmbeddingProviderAdapter {
  readonly id: EmbeddingProviderId;
  readonly name: string;
  readonly docsUrl: string;
  readonly defaultModel: string;
  readonly costTier: "free" | "paid";
  isConfigured(config?: EmbeddingCallConfig): boolean;
  embed(texts: string[], config?: EmbeddingCallConfig): Promise<EmbeddingResult>;
}

const LOCAL_FALLBACK_DIM = 256;

function normalizeL2(vec: number[]): number[] {
  const norm = Math.sqrt(vec.reduce((sum, v) => sum + v * v, 0)) || 1;
  return vec.map((v) => Math.fround(v / norm));
}

/**
 * Deterministic local word + character-trigram feature hashing embedder (256-dim float32).
 * Provides fast, zero-key, zero-network semantic similarity when ONNX/Transformers.js
 * is not present in lightweight serverless or offline test runtimes.
 */
export function localNgramEmbed(text: string): number[] {
  const vec = new Array<number>(LOCAL_FALLBACK_DIM).fill(0);
  const cleaned = text
    .toLowerCase()
    .replace(/[^a-z0-9+#.\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  const words = cleaned.split(" ").filter((w) => w.length >= 2);
  const features: Array<{ token: string; weight: number }> = [];

  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    features.push({ token: `w:${w}`, weight: 2.0 });
    if (i + 1 < words.length) {
      features.push({ token: `bi:${w}_${words[i + 1]}`, weight: 1.5 });
    }
    if (w.length >= 4) {
      for (let j = 0; j <= w.length - 3; j++) {
        features.push({ token: `tri:${w.slice(j, j + 3)}`, weight: 0.4 });
      }
    }
  }

  for (const { token, weight } of features) {
    const digest = crypto.createHash("sha256").update(token).digest();
    const idx = digest.readUInt16BE(0) % LOCAL_FALLBACK_DIM;
    const sign = (digest[2] & 1) === 0 ? 1 : -1;
    vec[idx] += sign * weight;
  }

  return normalizeL2(vec);
}

type TransformersPipelineFn = (
  input: string[],
  options: { pooling: "mean"; normalize: boolean }
) => Promise<{ tolist: () => number[][] }>;

let cachedLocalPipeline: TransformersPipelineFn | null | undefined = undefined;

async function tryLoadTransformersPipeline(modelId: string): Promise<TransformersPipelineFn | null> {
  if (env.NODE_ENV === "test") return null;
  if (cachedLocalPipeline !== undefined) return cachedLocalPipeline;
  try {
    // Optional dynamic import so Vercel Serverless stays under bundle limits when absent
    const modName = "@huggingface/transformers";
    const mod = (await import(/* webpackIgnore: true */ modName)) as {
      pipeline?: (task: string, model: string, opts?: Record<string, unknown>) => Promise<unknown>;
    };
    if (typeof mod.pipeline === "function") {
      cachedLocalPipeline = (await mod.pipeline("feature-extraction", modelId, {
        dtype: "q8",
      })) as TransformersPipelineFn;
      return cachedLocalPipeline;
    }
  } catch {
    // Package not installed or offline: gracefully fall back to deterministic local embedder
  }
  cachedLocalPipeline = null;
  return null;
}

export class LocalTransformersEmbeddingAdapter implements EmbeddingProviderAdapter {
  readonly id = "local-transformers" as const;
  readonly name = "Local In-Process Embeddings (Transformers.js / Deterministic Fallback)";
  readonly docsUrl = "https://huggingface.co/docs/transformers.js";
  readonly defaultModel = "Xenova/paraphrase-multilingual-MiniLM-L12-v2";
  readonly costTier = "free" as const;

  isConfigured(): boolean {
    return true;
  }

  async embed(texts: string[], config?: EmbeddingCallConfig): Promise<EmbeddingResult> {
    const started = Date.now();
    const requestedModel = config?.modelId || this.defaultModel;
    const pipe = await tryLoadTransformersPipeline(requestedModel);

    if (pipe) {
      const output = await pipe(texts, { pooling: "mean", normalize: true });
      const vectors = output.tolist().map((v) => v.map((n) => Math.fround(n)));
      return {
        vectors,
        providerId: this.id,
        modelId: requestedModel,
        dimension: vectors[0]?.length ?? 0,
        latencyMs: Date.now() - started,
      };
    }

    const vectors = texts.map(localNgramEmbed);
    return {
      vectors,
      providerId: this.id,
      modelId: "local-ngram-256d-v1",
      dimension: LOCAL_FALLBACK_DIM,
      latencyMs: Date.now() - started,
    };
  }
}

export class GeminiEmbeddingAdapter implements EmbeddingProviderAdapter {
  readonly id = "gemini-embed" as const;
  readonly name = "Google Gemini Embeddings (Free Tier)";
  readonly docsUrl = "https://aistudio.google.com/apikey";
  readonly defaultModel = "text-embedding-004";
  readonly costTier = "free" as const;
  private readonly gemini = new GeminiAdapter();

  isConfigured(config?: EmbeddingCallConfig): boolean {
    return this.gemini.isConfigured({ apiKey: config?.apiKey });
  }

  async embed(texts: string[], config?: EmbeddingCallConfig): Promise<EmbeddingResult> {
    const res = await this.gemini.embed(texts, {
      apiKey: config?.apiKey,
      model: config?.modelId || this.defaultModel,
    });
    return {
      vectors: res.vectors.map((v) => v.map((n) => Math.fround(n))),
      providerId: this.id,
      modelId: res.model,
      dimension: res.dimension,
      latencyMs: res.latencyMs,
    };
  }
}

export class OpenAiEmbeddingAdapter implements EmbeddingProviderAdapter {
  readonly id = "openai-embed" as const;
  readonly name = "OpenAI Embeddings (Paid BYOK Only)";
  readonly docsUrl = "https://platform.openai.com/api-keys";
  readonly defaultModel = "text-embedding-3-small";
  readonly costTier = "paid" as const;
  private readonly openai = new OpenAiPaidAdapter();

  isConfigured(config?: EmbeddingCallConfig): boolean {
    return this.openai.isConfigured({ apiKey: config?.apiKey });
  }

  async embed(texts: string[], config?: EmbeddingCallConfig): Promise<EmbeddingResult> {
    const res = await this.openai.embed(texts, {
      apiKey: config?.apiKey,
      model: config?.modelId || this.defaultModel,
      timeoutMs: config?.timeoutMs,
    });
    return {
      vectors: res.vectors.map((v) => v.map((n) => Math.fround(n))),
      providerId: this.id,
      modelId: res.model,
      dimension: res.dimension,
      latencyMs: res.latencyMs,
    };
  }
}

export class CohereEmbeddingAdapter implements EmbeddingProviderAdapter {
  readonly id = "cohere-embed" as const;
  readonly name = "Cohere Embeddings (Paid BYOK Only)";
  readonly docsUrl = "https://dashboard.cohere.com/api-keys";
  readonly defaultModel = "embed-multilingual-v3.0";
  readonly costTier = "paid" as const;

  isConfigured(config?: EmbeddingCallConfig): boolean {
    return Boolean(config?.apiKey?.trim());
  }

  async embed(texts: string[], config?: EmbeddingCallConfig): Promise<EmbeddingResult> {
    const apiKey = config?.apiKey?.trim();
    if (!apiKey) {
      throw new HttpError(503, "Cohere is a paid BYOK embedding adapter and is disabled until a key is added");
    }
    const started = Date.now();
    const model = config?.modelId || this.defaultModel;
    const res = await fetch("https://api.cohere.com/v2/embed", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        texts,
        input_type: "search_document",
        embedding_types: ["float"],
      }),
      signal: AbortSignal.timeout(config?.timeoutMs ?? 20_000),
    });
    if (!res.ok) {
      throw new HttpError(res.status >= 500 ? 502 : res.status, `Cohere embed HTTP ${res.status}`);
    }
    const data = (await res.json()) as { embeddings?: { float?: number[][] } };
    const vectors = (data.embeddings?.float ?? []).map((v) => v.map((n) => Math.fround(n)));
    return {
      vectors,
      providerId: this.id,
      modelId: model,
      dimension: vectors[0]?.length ?? 0,
      latencyMs: Date.now() - started,
    };
  }
}

export class VoyageEmbeddingAdapter implements EmbeddingProviderAdapter {
  readonly id = "voyage-embed" as const;
  readonly name = "Voyage AI Embeddings (Paid BYOK Only)";
  readonly docsUrl = "https://dash.voyageai.com/api-keys";
  readonly defaultModel = "voyage-3-lite";
  readonly costTier = "paid" as const;

  isConfigured(config?: EmbeddingCallConfig): boolean {
    return Boolean(config?.apiKey?.trim());
  }

  async embed(texts: string[], config?: EmbeddingCallConfig): Promise<EmbeddingResult> {
    const apiKey = config?.apiKey?.trim();
    if (!apiKey) {
      throw new HttpError(503, "Voyage is a paid BYOK embedding adapter and is disabled until a key is added");
    }
    const started = Date.now();
    const model = config?.modelId || this.defaultModel;
    const res = await fetch("https://api.voyageai.com/v1/embeddings", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({ model, input: texts }),
      signal: AbortSignal.timeout(config?.timeoutMs ?? 20_000),
    });
    if (!res.ok) {
      throw new HttpError(res.status >= 500 ? 502 : res.status, `Voyage embed HTTP ${res.status}`);
    }
    const data = (await res.json()) as { data?: Array<{ embedding?: number[] }> };
    const vectors = (data.data ?? []).map((d) => (d.embedding ?? []).map((n) => Math.fround(n)));
    return {
      vectors,
      providerId: this.id,
      modelId: model,
      dimension: vectors[0]?.length ?? 0,
      latencyMs: Date.now() - started,
    };
  }
}

export const embeddingAdapters: Record<EmbeddingProviderId, EmbeddingProviderAdapter> = {
  "local-transformers": new LocalTransformersEmbeddingAdapter(),
  "gemini-embed": new GeminiEmbeddingAdapter(),
  "openai-embed": new OpenAiEmbeddingAdapter(),
  "cohere-embed": new CohereEmbeddingAdapter(),
  "voyage-embed": new VoyageEmbeddingAdapter(),
};

export function listEmbeddingAdapters(): EmbeddingProviderAdapter[] {
  return Object.values(embeddingAdapters);
}

/**
 * Embedding provider chain: local model first by default (free, zero keys),
 * or explicit user/admin provider override with automatic fallback to local.
 */
export async function embedTextsWithChain(
  texts: string[],
  options?: {
    preferredProvider?: EmbeddingProviderId;
    apiKey?: string;
    modelId?: string;
    localOnly?: boolean;
  }
): Promise<EmbeddingResult> {
  if (texts.length === 0) {
    return {
      vectors: [],
      providerId: "local-transformers",
      modelId: "local-ngram-256d-v1",
      dimension: LOCAL_FALLBACK_DIM,
      latencyMs: 0,
    };
  }

  if (!options?.localOnly && options?.preferredProvider && options.preferredProvider !== "local-transformers") {
    const adapter = embeddingAdapters[options.preferredProvider];
    if (adapter && adapter.isConfigured({ apiKey: options.apiKey })) {
      try {
        return await adapter.embed(texts, { apiKey: options.apiKey, modelId: options.modelId });
      } catch {
        // fall through to local embeddings
      }
    }
  }

  return embeddingAdapters["local-transformers"].embed(texts, { modelId: options?.modelId });
}
