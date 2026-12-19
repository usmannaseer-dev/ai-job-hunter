import type { Request, Response } from "express";
import { AiCallLog } from "../models/AiCallLog.js";
import { AiProviderConfig } from "../models/AiProviderConfig.js";
import { listAllAdapters } from "../services/ai/adapters/index.js";
import { aiRouter } from "../services/ai/router.js";
import type { AiProviderId } from "../services/ai/types.js";
import { listEmbeddingAdapters } from "../services/rag/embeddings.js";
import { extractAuditContext, recordAuditEvent } from "../services/audit.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { HttpError } from "../utils/HttpError.js";
import { decryptSecretKey, encryptSecretKey, maskApiKey } from "../utils/keyCrypto.js";
import { getParamString } from "../utils/params.js";

export const listAdminAiProviders = asyncHandler(async (_req: Request, res: Response) => {
  const savedDocs = await AiProviderConfig.find({}).lean();
  const savedMap = new Map(savedDocs.map((d) => [d.providerId, d]));
  const health = aiRouter.getHealthStatus();
  const healthMap = new Map(health.providers.map((p) => [p.id, p]));

  const providers = listAllAdapters().map((adapter, index) => {
    const saved = savedMap.get(adapter.id);
    const live = healthMap.get(adapter.id);
    return {
      providerId: adapter.id,
      name: adapter.name,
      docsUrl: adapter.docsUrl,
      costTier: adapter.capabilities.costTier,
      supportsEmbeddings: adapter.capabilities.supportsEmbeddings,
      defaultFastModel: adapter.defaultFastModel,
      defaultStrongModel: adapter.defaultStrongModel,
      enabled: adapter.id === "local-rule" ? true : (saved?.enabled ?? adapter.isConfigured()),
      priority: saved?.priority ?? (index + 1) * 10,
      modelOverride: saved?.modelOverride ?? "",
      accountId: saved?.accountId ?? "",
      hasStoredKey: Boolean(saved?.encryptedApiKey),
      keyMask: saved?.keyMask ?? null,
      envConfigured: adapter.isConfigured(),
      circuitState: live?.circuitState ?? "closed",
      failures: live?.failures ?? 0,
      lastTestedAt: saved?.lastTestedAt ?? null,
      lastTestStatus: saved?.lastTestStatus ?? null,
      lastTestMessage: saved?.lastTestMessage ?? null,
    };
  });

  providers.sort((a, b) => a.priority - b.priority);

  const embeddingProviders = listEmbeddingAdapters().map((adapter) => ({
    providerId: adapter.id,
    name: adapter.name,
    docsUrl: adapter.docsUrl,
    costTier: adapter.costTier,
    defaultModel: adapter.defaultModel,
    configured: adapter.isConfigured(),
  }));

  res.json({
    killSwitchActive: health.killSwitchActive,
    hostAiMode: health.hostAiMode,
    providers,
    embeddingProviders,
  });
});

export const upsertAdminAiProvider = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw new HttpError(401, "Authentication required");
  const providerId = getParamString(req, "providerId") as AiProviderId;

  const existing = await AiProviderConfig.findOne({ providerId });
  const doc =
    existing ??
    new AiProviderConfig({
      providerId,
      category: "llm",
    });

  if (typeof req.body.enabled === "boolean") doc.enabled = req.body.enabled;
  if (typeof req.body.priority === "number") doc.priority = req.body.priority;
  if (typeof req.body.modelOverride === "string") {
    doc.modelOverride = req.body.modelOverride.trim() || undefined;
  }
  if (typeof req.body.accountId === "string") {
    doc.accountId = req.body.accountId.trim() || undefined;
  }

  let keyAction = "unchanged";
  if (req.body.clearApiKey === true) {
    doc.encryptedApiKey = undefined;
    doc.keyMask = undefined;
    keyAction = "deleted";
  } else if (typeof req.body.apiKey === "string" && req.body.apiKey.trim().length > 0) {
    const raw = req.body.apiKey.trim();
    doc.encryptedApiKey = encryptSecretKey(raw);
    doc.keyMask = maskApiKey(raw);
    keyAction = existing?.encryptedApiKey ? "rotated" : "added";
  }

  doc.updatedBy = req.user._id as typeof doc.updatedBy;
  await doc.save();

  await recordAuditEvent({
    userId: String(req.user._id),
    action: "admin.ai_provider.updated",
    context: extractAuditContext(req),
    metadata: { providerId, enabled: doc.enabled, priority: doc.priority, keyAction },
  });

  res.json({
    provider: {
      providerId: doc.providerId,
      enabled: doc.enabled,
      priority: doc.priority,
      modelOverride: doc.modelOverride ?? "",
      accountId: doc.accountId ?? "",
      hasStoredKey: Boolean(doc.encryptedApiKey),
      keyMask: doc.keyMask ?? null,
    },
  });
});

export const testAdminAiProvider = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw new HttpError(401, "Authentication required");
  const providerId = getParamString(req, "providerId") as AiProviderId;

  const adapter = listAllAdapters().find((a) => a.id === providerId);
  if (!adapter) throw new HttpError(404, "AI provider not found");

  const saved = await AiProviderConfig.findOne({ providerId });
  const apiKey = saved?.encryptedApiKey ? decryptSecretKey(saved.encryptedApiKey) : undefined;

  if (!adapter.isConfigured({ apiKey, accountId: saved?.accountId })) {
    throw new HttpError(400, `${adapter.name} is not configured with an API key`);
  }

  const started = Date.now();
  let ok = false;
  let message = "Connection verified";
  try {
    const out = await adapter.generateText(
      { prompt: "Reply with the single word OK.", maxOutputTokens: 16, task: "classify" },
      { apiKey, accountId: saved?.accountId, model: saved?.modelOverride, timeoutMs: 8000 }
    );
    ok = out.text.trim().length > 0;
    message = ok ? `OK (${out.model}, ${Date.now() - started}ms)` : "Empty response";
  } catch (err) {
    ok = false;
    message = err instanceof Error ? err.message.slice(0, 200) : "Provider connection failed";
  }

  await AiProviderConfig.findOneAndUpdate(
    { providerId },
    {
      $set: {
        lastTestedAt: new Date(),
        lastTestStatus: ok ? "ok" : "error",
        lastTestMessage: message,
      },
    },
    { upsert: true }
  );

  await recordAuditEvent({
    userId: String(req.user._id),
    action: "admin.ai_provider.tested",
    context: extractAuditContext(req),
    metadata: { providerId, ok },
  });

  res.json({ ok, providerId, latencyMs: Date.now() - started, message });
});

export const toggleAdminKillSwitch = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw new HttpError(401, "Authentication required");
  const enabled = Boolean(req.body.enabled);
  aiRouter.setKillSwitch(enabled);

  await recordAuditEvent({
    userId: String(req.user._id),
    action: "admin.ai_killswitch.updated",
    context: extractAuditContext(req),
    metadata: { killSwitchActive: enabled },
  });

  res.json({ killSwitchActive: aiRouter.isKillSwitchActive() });
});

export const getAdminAiMetrics = asyncHandler(async (_req: Request, res: Response) => {
  const [byProvider, byErrorClass, totalCalls] = await Promise.all([
    AiCallLog.aggregate<{
      _id: string;
      calls: number;
      errors: number;
      cached: number;
      avgLatencyMs: number;
      totalTokens: number;
    }>([
      {
        $group: {
          _id: "$providerId",
          calls: { $sum: 1 },
          errors: { $sum: { $cond: [{ $eq: ["$status", "error"] }, 1, 0] } },
          cached: { $sum: { $cond: [{ $eq: ["$status", "cached"] }, 1, 0] } },
          avgLatencyMs: { $avg: "$latencyMs" },
          totalTokens: {
            $sum: {
              $add: [{ $ifNull: ["$inputTokens", 0] }, { $ifNull: ["$outputTokens", 0] }],
            },
          },
        },
      },
      { $sort: { calls: -1 } },
    ]),
    AiCallLog.aggregate<{ _id: string; count: number }>([
      { $match: { status: "error", errorClass: { $exists: true } } },
      { $group: { _id: "$errorClass", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]),
    AiCallLog.countDocuments({}),
  ]);

  res.json({
    totalCalls,
    byProvider: byProvider.map((p) => ({
      providerId: p._id,
      calls: p.calls,
      errors: p.errors,
      cached: p.cached,
      avgLatencyMs: Math.round(p.avgLatencyMs ?? 0),
      totalTokens: p.totalTokens,
    })),
    byErrorClass: byErrorClass.map((e) => ({
      errorClass: e._id,
      count: e.count,
    })),
  });
});
