import crypto from "node:crypto";
import { env } from "../../config/env.js";
import { logger } from "../../config/logger.js";
import { AiResponseCache } from "../../models/AiResponseCache.js";
import type { IUser } from "../../models/User.js";
import { decryptSecretKey } from "../../utils/keyCrypto.js";
import { decryptApiKey } from "../aiQuota.service.js";
import { allAdapters } from "./adapters/index.js";
import { CircuitBreakerRegistry, withExponentialBackoff } from "./circuitBreaker.js";
import { classifyAiError, recordAiCallLog } from "./observability.js";
import { fitToTokenBudget, selectModelTier } from "./tokenBudget.js";
import type {
  AiEmbedResponse,
  AiJsonRequest,
  AiJsonResponse,
  AiProviderAdapter,
  AiProviderId,
  AiTextRequest,
  AiTextResponse,
  ProviderCallConfig,
} from "./types.js";

export interface RouterExecutionOptions {
  user?: IUser;
  userProviderOverride?: {
    providerId: AiProviderId;
    apiKey: string;
    model?: string;
    accountId?: string;
  };
  preferredProviders?: AiProviderId[];
  allowRuleFallback?: boolean;
  containsCvData?: boolean;
  cacheTtlSeconds?: number;
  promptVersion?: string;
  retryBaseDelayMs?: number;
}

interface CandidateCall {
  adapter: AiProviderAdapter;
  config?: ProviderCallConfig;
  usesHostKey: boolean;
}

const DEFAULT_FREE_PRIORITY: AiProviderId[] = [
  "gemini",
  "groq",
  "openrouter",
  "cloudflare",
  "huggingface",
];

function computeCacheKey(
  req: AiTextRequest,
  promptVersion: string,
  kind: "text" | "json"
): string {
  const payload = JSON.stringify({
    kind,
    promptVersion,
    task: req.task ?? "default",
    system: req.system ?? "",
    prompt: req.prompt,
    history: req.history ?? [],
  });
  return crypto.createHash("sha256").update(payload).digest("hex");
}

function getTodayUtc(): string {
  return new Date().toISOString().slice(0, 10);
}

export class AiRouter {
  private readonly adapters = new Map<AiProviderId, AiProviderAdapter>();
  private readonly breaker = new CircuitBreakerRegistry(3, 60_000);
  private killSwitchActive = false;

  constructor(initialAdapters?: AiProviderAdapter[]) {
    const list = initialAdapters ?? Object.values(allAdapters);
    for (const adapter of list) {
      this.adapters.set(adapter.id, adapter);
    }
  }

  registerAdapter(adapter: AiProviderAdapter): void {
    this.adapters.set(adapter.id, adapter);
  }

  setKillSwitch(enabled: boolean): void {
    this.killSwitchActive = enabled;
  }

  isKillSwitchActive(): boolean {
    return this.killSwitchActive;
  }

  getHealthStatus() {
    const breakers = this.breaker.snapshot();
    return {
      killSwitchActive: this.killSwitchActive,
      hostAiMode: env.HOST_AI_MODE,
      providers: Array.from(this.adapters.values()).map((a) => ({
        id: a.id,
        name: a.name,
        costTier: a.capabilities.costTier,
        configured: a.isConfigured(),
        circuitState: breakers[a.id]?.state ?? "closed",
        failures: breakers[a.id]?.failures ?? 0,
      })),
    };
  }

  resetForTests(): void {
    this.breaker.reset();
    this.killSwitchActive = false;
  }

  private async canUseHostQuota(user?: IUser): Promise<boolean> {
    if (env.HOST_AI_MODE === "disabled") return false;
    if (env.HOST_AI_MODE === "admin_only") {
      return user?.role === "admin";
    }
    if (!user || user.role === "admin") return true;

    const today = getTodayUtc();
    if (user.aiUsageDate !== today) {
      user.aiUsageDate = today;
      user.aiCallsToday = 0;
    }
    return user.aiCallsToday < env.DAILY_AI_LIMIT;
  }

  private async recordHostQuotaUse(user?: IUser): Promise<void> {
    if (!user || user.role === "admin" || env.HOST_AI_MODE !== "limited") return;
    const today = getTodayUtc();
    if (user.aiUsageDate !== today) {
      user.aiUsageDate = today;
      user.aiCallsToday = 0;
    }
    user.aiCallsToday += 1;
    await user.save().catch(() => {
      // ignore non-persistent test user objects
    });
  }

  private async buildCandidateChain(options?: RouterExecutionOptions): Promise<CandidateCall[]> {
    const chain: CandidateCall[] = [];
    const seen = new Set<string>();

    const localOnly =
      Boolean(options?.user?.localOnlyAiMode) ||
      (Boolean(options?.containsCvData) &&
        Boolean(options?.user) &&
        !options?.user?.aiExternalConsent);

    if (!this.killSwitchActive && !localOnly) {
      // 1. Explicit per-request BYOK override
      if (options?.userProviderOverride) {
        const adapter = this.adapters.get(options.userProviderOverride.providerId);
        if (adapter) {
          chain.push({
            adapter,
            config: {
              apiKey: options.userProviderOverride.apiKey,
              model: options.userProviderOverride.model,
              accountId: options.userProviderOverride.accountId,
            },
            usesHostKey: false,
          });
          seen.add(`byok:${adapter.id}`);
        }
      }

      // 2. Stored user multi-provider BYOK keys
      for (const entry of options?.user?.personalAiKeys ?? []) {
        const adapter = this.adapters.get(entry.providerId as AiProviderId);
        if (!adapter || seen.has(`byok:${adapter.id}`)) continue;
        try {
          const decrypted = decryptSecretKey(entry.encryptedKey);
          chain.push({ adapter, config: { apiKey: decrypted }, usesHostKey: false });
          seen.add(`byok:${adapter.id}`);
        } catch (err) {
          logger.warn({ err, providerId: entry.providerId }, "Failed to decrypt personal BYOK key");
        }
      }

      // 2b. Legacy stored user BYOK Gemini key
      if (options?.user?.encryptedGeminiApiKey && !seen.has("byok:gemini")) {
        const gemini = this.adapters.get("gemini");
        if (gemini) {
          try {
            const decrypted = decryptApiKey(options.user.encryptedGeminiApiKey);
            chain.push({ adapter: gemini, config: { apiKey: decrypted }, usesHostKey: false });
            seen.add("byok:gemini");
          } catch (err) {
            logger.warn({ err }, "Failed to decrypt user BYOK Gemini key");
          }
        }
      }

      // 3. Configured free-tier host providers (respecting HOST_AI_MODE & quota)
      const hostAllowed = await this.canUseHostQuota(options?.user);
      if (hostAllowed) {
        const order = options?.preferredProviders ?? DEFAULT_FREE_PRIORITY;
        for (const id of order) {
          if (id === "local-rule") continue;
          const adapter = this.adapters.get(id);
          if (!adapter || !adapter.isConfigured()) continue;
          if (!this.breaker.canAttempt(id)) continue;
          chain.push({ adapter, usesHostKey: true });
        }
      }
    }

    // 4. Always-available local rule-based fallback (works with zero AI keys)
    if (options?.allowRuleFallback !== false) {
      const local = this.adapters.get("local-rule");
      if (local) {
        chain.push({ adapter: local, usesHostKey: false });
      }
    }

    return chain;
  }

  private async readCache(cacheKey: string): Promise<{
    providerId: AiProviderId;
    model: string;
    responseText: string;
  } | null> {
    try {
      const doc = await AiResponseCache.findOne({
        cacheKey,
        expiresAt: { $gt: new Date() },
      }).lean();
      if (!doc) return null;
      return {
        providerId: doc.providerId as AiProviderId,
        model: doc.modelId,
        responseText: doc.responseText,
      };
    } catch {
      return null;
    }
  }

  private async writeCache(
    cacheKey: string,
    providerId: AiProviderId,
    model: string,
    responseText: string,
    ttlSeconds: number
  ): Promise<void> {
    try {
      await AiResponseCache.findOneAndUpdate(
        { cacheKey },
        {
          cacheKey,
          providerId,
          modelId: model,
          responseText: responseText.slice(0, 24_000),
          expiresAt: new Date(Date.now() + ttlSeconds * 1000),
        },
        { upsert: true }
      );
    } catch {
      // fail-soft when DB is not connected
    }
  }

  async generateText(
    req: AiTextRequest,
    options?: RouterExecutionOptions
  ): Promise<AiTextResponse & { cached?: boolean }> {
    const ttl = options?.cacheTtlSeconds ?? 0;
    const cacheKey = ttl > 0 ? computeCacheKey(req, options?.promptVersion ?? "v1", "text") : null;

    if (cacheKey) {
      const cached = await this.readCache(cacheKey);
      if (cached) {
        void recordAiCallLog({
          userId: options?.user ? String(options.user._id) : undefined,
          providerId: cached.providerId,
          modelId: cached.model,
          task: req.task,
          status: "cached",
          latencyMs: 0,
        });
        return {
          text: cached.responseText,
          providerId: cached.providerId,
          model: cached.model,
          latencyMs: 0,
          cached: true,
        };
      }
    }

    const chain = await this.buildCandidateChain(options);
    let lastErr: unknown;

    for (const candidate of chain) {
      try {
        const tier = selectModelTier(req.task);
        const budgeted = fitToTokenBudget(
          req,
          candidate.adapter.capabilities.maxInputTokens,
          req.maxOutputTokens ?? 1024
        );
        const callConfig: ProviderCallConfig = {
          ...(candidate.config ?? {}),
          model:
            candidate.config?.model ??
            (tier === "fast"
              ? candidate.adapter.defaultFastModel
              : candidate.adapter.defaultStrongModel),
        };
        const res = await withExponentialBackoff(
          () => candidate.adapter.generateText(budgeted.req, callConfig),
          { maxRetries: candidate.adapter.id === "local-rule" ? 0 : 1, baseDelayMs: options?.retryBaseDelayMs ?? 150 }
        );
        this.breaker.recordSuccess(candidate.adapter.id);
        void recordAiCallLog({
          userId: options?.user ? String(options.user._id) : undefined,
          providerId: res.providerId,
          modelId: res.model,
          task: req.task,
          status: "ok",
          latencyMs: res.latencyMs,
          inputTokens: res.inputTokens,
          outputTokens: res.outputTokens,
        });
        if (candidate.usesHostKey) {
          await this.recordHostQuotaUse(options?.user);
        }
        if (cacheKey && ttl > 0 && candidate.adapter.id !== "local-rule") {
          await this.writeCache(cacheKey, res.providerId, res.model, res.text, ttl);
        }
        return res;
      } catch (err) {
        lastErr = err;
        void recordAiCallLog({
          userId: options?.user ? String(options.user._id) : undefined,
          providerId: candidate.adapter.id,
          modelId: candidate.config?.model ?? candidate.adapter.defaultStrongModel,
          task: req.task,
          status: "error",
          latencyMs: 0,
          errorClass: classifyAiError(err),
        });
        if (candidate.adapter.id !== "local-rule") {
          this.breaker.recordFailure(candidate.adapter.id, err);
        }
        logger.warn({ providerId: candidate.adapter.id, err }, "AI provider failed; trying next fallback");
      }
    }

    throw lastErr instanceof Error ? lastErr : new Error("No AI provider available");
  }

  async generateJSON<T>(
    req: AiJsonRequest<T>,
    options?: RouterExecutionOptions
  ): Promise<AiJsonResponse<T> & { cached?: boolean }> {
    const ttl = options?.cacheTtlSeconds ?? 0;
    const cacheKey = ttl > 0 ? computeCacheKey(req, options?.promptVersion ?? "v1", "json") : null;

    if (cacheKey) {
      const cached = await this.readCache(cacheKey);
      if (cached) {
        try {
          const data = req.schema.parse(JSON.parse(cached.responseText));
          void recordAiCallLog({
            userId: options?.user ? String(options.user._id) : undefined,
            providerId: cached.providerId,
            modelId: cached.model,
            task: req.task,
            status: "cached",
            latencyMs: 0,
          });
          return {
            data,
            rawText: cached.responseText,
            providerId: cached.providerId,
            model: cached.model,
            latencyMs: 0,
            cached: true,
          };
        } catch {
          // cache entry invalid for schema; continue to live providers
        }
      }
    }

    const chain = await this.buildCandidateChain(options);
    let lastErr: unknown;

    for (const candidate of chain) {
      try {
        const tier = selectModelTier(req.task);
        const budgeted = fitToTokenBudget(
          req,
          candidate.adapter.capabilities.maxInputTokens,
          req.maxOutputTokens ?? 1024
        );
        const callConfig: ProviderCallConfig = {
          ...(candidate.config ?? {}),
          model:
            candidate.config?.model ??
            (tier === "fast"
              ? candidate.adapter.defaultFastModel
              : candidate.adapter.defaultStrongModel),
        };
        const res = await withExponentialBackoff(
          () =>
            candidate.adapter.generateJSON(
              { ...req, prompt: budgeted.req.prompt, history: budgeted.req.history },
              callConfig
            ),
          { maxRetries: candidate.adapter.id === "local-rule" ? 0 : 1, baseDelayMs: options?.retryBaseDelayMs ?? 150 }
        );
        this.breaker.recordSuccess(candidate.adapter.id);
        void recordAiCallLog({
          userId: options?.user ? String(options.user._id) : undefined,
          providerId: res.providerId,
          modelId: res.model,
          task: req.task,
          status: "ok",
          latencyMs: res.latencyMs,
          inputTokens: res.inputTokens,
          outputTokens: res.outputTokens,
        });
        if (candidate.usesHostKey) {
          await this.recordHostQuotaUse(options?.user);
        }
        if (cacheKey && ttl > 0 && candidate.adapter.id !== "local-rule") {
          await this.writeCache(cacheKey, res.providerId, res.model, JSON.stringify(res.data), ttl);
        }
        return res;
      } catch (err) {
        lastErr = err;
        void recordAiCallLog({
          userId: options?.user ? String(options.user._id) : undefined,
          providerId: candidate.adapter.id,
          modelId: candidate.config?.model ?? candidate.adapter.defaultFastModel,
          task: req.task,
          status: "error",
          latencyMs: 0,
          errorClass: classifyAiError(err),
        });
        if (candidate.adapter.id !== "local-rule") {
          this.breaker.recordFailure(candidate.adapter.id, err);
        }
        logger.warn({ providerId: candidate.adapter.id, err }, "AI JSON provider failed; trying next fallback");
      }
    }

    throw lastErr instanceof Error ? lastErr : new Error("No AI provider available");
  }

  async *stream(req: AiTextRequest, options?: RouterExecutionOptions): AsyncIterable<string> {
    const chain = await this.buildCandidateChain(options);
    let lastErr: unknown;

    for (const candidate of chain) {
      let emitted = false;
      try {
        const tier = selectModelTier(req.task);
        const budgeted = fitToTokenBudget(
          req,
          candidate.adapter.capabilities.maxInputTokens,
          req.maxOutputTokens ?? 1024
        );
        const callConfig: ProviderCallConfig = {
          ...(candidate.config ?? {}),
          model:
            candidate.config?.model ??
            (tier === "fast"
              ? candidate.adapter.defaultFastModel
              : candidate.adapter.defaultStrongModel),
        };
        for await (const chunk of candidate.adapter.stream(budgeted.req, callConfig)) {
          emitted = true;
          yield chunk;
        }
        this.breaker.recordSuccess(candidate.adapter.id);
        if (candidate.usesHostKey) {
          await this.recordHostQuotaUse(options?.user);
        }
        return;
      } catch (err) {
        lastErr = err;
        if (candidate.adapter.id !== "local-rule") {
          this.breaker.recordFailure(candidate.adapter.id, err);
        }
        if (emitted) throw err;
        logger.warn({ providerId: candidate.adapter.id, err }, "AI stream provider failed; trying next fallback");
      }
    }

    throw lastErr instanceof Error ? lastErr : new Error("No AI stream provider available");
  }

  async embed(texts: string[], options?: RouterExecutionOptions): Promise<AiEmbedResponse> {
    const chain = await this.buildCandidateChain(options);
    let lastErr: unknown;

    for (const candidate of chain) {
      if (!candidate.adapter.capabilities.supportsEmbeddings || !candidate.adapter.embed) {
        continue;
      }
      try {
        const res = await candidate.adapter.embed(texts, candidate.config);
        this.breaker.recordSuccess(candidate.adapter.id);
        return res;
      } catch (err) {
        lastErr = err;
        if (candidate.adapter.id !== "local-rule") {
          this.breaker.recordFailure(candidate.adapter.id, err);
        }
      }
    }

    throw lastErr instanceof Error ? lastErr : new Error("No embedding provider available");
  }
}

export const aiRouter = new AiRouter();
