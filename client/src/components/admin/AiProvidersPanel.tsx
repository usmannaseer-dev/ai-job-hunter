"use client";

import { ExternalLink, KeyRound, Play, Power, Trash2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { apiFetch } from "@/lib/api";

interface AdminAiProvider {
  providerId: string;
  name: string;
  docsUrl: string;
  costTier: "free" | "paid";
  supportsEmbeddings: boolean;
  defaultFastModel: string;
  defaultStrongModel: string;
  enabled: boolean;
  priority: number;
  modelOverride: string;
  accountId: string;
  hasStoredKey: boolean;
  keyMask: string | null;
  envConfigured: boolean;
  circuitState: "closed" | "open" | "half-open";
  failures: number;
  lastTestedAt: string | null;
  lastTestStatus: "ok" | "error" | null;
  lastTestMessage: string | null;
}

interface AiMetricsSummary {
  totalCalls: number;
  byProvider: Array<{
    providerId: string;
    calls: number;
    errors: number;
    cached: number;
    avgLatencyMs: number;
    totalTokens: number;
  }>;
  byErrorClass: Array<{ errorClass: string; count: number }>;
}

interface AdminEmbeddingProvider {
  providerId: string;
  name: string;
  docsUrl: string;
  costTier: "free" | "paid";
  defaultModel: string;
  configured: boolean;
}

export function AiProvidersPanel() {
  const [providers, setProviders] = useState<AdminAiProvider[]>([]);
  const [embeddingProviders, setEmbeddingProviders] = useState<AdminEmbeddingProvider[]>([]);
  const [metrics, setMetrics] = useState<AiMetricsSummary | null>(null);
  const [killSwitchActive, setKillSwitchActive] = useState(false);
  const [keyDrafts, setKeyDrafts] = useState<Record<string, string>>({});
  const [priorityDrafts, setPriorityDrafts] = useState<Record<string, number>>({});
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadProviders = useCallback(async () => {
    try {
      const [data, metricsRes] = await Promise.all([
        apiFetch<{
          killSwitchActive: boolean;
          providers: AdminAiProvider[];
          embeddingProviders?: AdminEmbeddingProvider[];
        }>("/admin/ai-providers"),
        apiFetch<AiMetricsSummary>("/admin/ai-metrics").catch(() => null),
      ]);
      setKillSwitchActive(data.killSwitchActive);
      setProviders(data.providers);
      setEmbeddingProviders(data.embeddingProviders ?? []);
      if (metricsRes && Array.isArray(metricsRes.byProvider)) {
        setMetrics(metricsRes);
      }
      const nextPriorities: Record<string, number> = {};
      for (const p of data.providers) {
        nextPriorities[p.providerId] = p.priority;
      }
      setPriorityDrafts(nextPriorities);
    } catch {
      // handled silently if not admin
    }
  }, []);

  useEffect(() => {
    void loadProviders();
  }, [loadProviders]);

  const handleSaveProvider = async (
    providerId: string,
    patch: { enabled?: boolean; priority?: number; apiKey?: string; clearApiKey?: boolean }
  ) => {
    setBusyId(providerId);
    setStatusMessage(null);
    try {
      await apiFetch(`/admin/ai-providers/${providerId}`, {
        method: "PUT",
        body: JSON.stringify(patch),
      });
      setKeyDrafts((prev) => ({ ...prev, [providerId]: "" }));
      setStatusMessage(`Updated ${providerId} configuration.`);
      await loadProviders();
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : "Failed to update provider");
    } finally {
      setBusyId(null);
    }
  };

  const handleTestProvider = async (providerId: string) => {
    setBusyId(providerId);
    setStatusMessage(null);
    try {
      const res = await apiFetch<{ ok: boolean; message: string }>(
        `/admin/ai-providers/${providerId}/test`,
        { method: "POST" }
      );
      setStatusMessage(`${providerId}: ${res.message}`);
      await loadProviders();
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : "Test failed");
    } finally {
      setBusyId(null);
    }
  };

  const handleKillSwitch = async () => {
    setBusyId("kill-switch");
    try {
      const res = await apiFetch<{ killSwitchActive: boolean }>("/admin/ai-providers/kill-switch", {
        method: "POST",
        body: JSON.stringify({ enabled: !killSwitchActive }),
      });
      setKillSwitchActive(res.killSwitchActive);
      setStatusMessage(
        res.killSwitchActive
          ? "Global AI Kill Switch ENABLED — all requests routed to local zero-key fallback."
          : "Global AI Kill Switch disabled."
      );
    } finally {
      setBusyId(null);
    }
  };

  return (
    <Card className="bg-white">
      <CardHeader className="flex flex-wrap items-start justify-between gap-4 sm:flex-row">
        <div>
          <CardTitle className="flex items-center gap-2 text-base">
            <KeyRound className="h-4 w-4 text-indigo-600" />
            AI Providers (Free-First Router)
          </CardTitle>
          <CardDescription>
            Bring your own key. No key is included in this project. Keys are encrypted with
            AES-256-GCM at rest and never returned to the browser.
          </CardDescription>
        </div>
        <Button
          variant={killSwitchActive ? "default" : "outline"}
          size="sm"
          disabled={busyId === "kill-switch"}
          onClick={() => void handleKillSwitch()}
          className={killSwitchActive ? "bg-rose-600 hover:bg-rose-700" : ""}
        >
          <Power className="h-3.5 w-3.5" />
          {killSwitchActive ? "Kill Switch: ON (Local Only)" : "Global Kill Switch: OFF"}
        </Button>
      </CardHeader>
      <CardContent className="space-y-4">
        {statusMessage && (
          <div className="rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs text-indigo-800">
            {statusMessage}
          </div>
        )}

        <div className="grid gap-3">
          {providers.map((p) => {
            const isLocal = p.providerId === "local-rule";
            return (
              <div
                key={p.providerId}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-sm text-slate-900">{p.name}</span>
                    <Badge variant="secondary">{p.costTier}</Badge>
                    <Badge variant={p.circuitState === "closed" ? "success" : "warning"}>
                      circuit: {p.circuitState}
                    </Badge>
                    {p.keyMask && (
                      <span className="font-mono text-xs text-slate-500">Key: {p.keyMask}</span>
                    )}
                  </div>
                  <a
                    href={p.docsUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 hover:underline"
                  >
                    Get a free key
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>

                {!isLocal && (
                  <div className="flex flex-wrap items-center gap-2">
                    <Input
                      type="password"
                      placeholder={
                        p.hasStoredKey ? "Enter new key to rotate..." : "Paste API key..."
                      }
                      value={keyDrafts[p.providerId] ?? ""}
                      onChange={(e) =>
                        setKeyDrafts((prev) => ({ ...prev, [p.providerId]: e.target.value }))
                      }
                      className="max-w-xs bg-white text-xs"
                    />
                    <Input
                      type="number"
                      min={1}
                      max={100}
                      aria-label={`${p.providerId} priority`}
                      value={priorityDrafts[p.providerId] ?? p.priority}
                      onChange={(e) =>
                        setPriorityDrafts((prev) => ({
                          ...prev,
                          [p.providerId]: Number(e.target.value),
                        }))
                      }
                      className="w-20 bg-white text-xs"
                    />
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={busyId === p.providerId}
                      onClick={() =>
                        void handleSaveProvider(p.providerId, {
                          enabled: !p.enabled,
                          priority: priorityDrafts[p.providerId] ?? p.priority,
                        })
                      }
                    >
                      {p.enabled ? "Disable" : "Enable"}
                    </Button>
                    <Button
                      size="sm"
                      disabled={busyId === p.providerId}
                      onClick={() =>
                        void handleSaveProvider(p.providerId, {
                          enabled: true,
                          priority: priorityDrafts[p.providerId] ?? p.priority,
                          ...(keyDrafts[p.providerId]?.trim()
                            ? { apiKey: keyDrafts[p.providerId].trim() }
                            : {}),
                        })
                      }
                    >
                      Save
                    </Button>
                    {p.hasStoredKey && (
                      <Button
                        size="sm"
                        variant="ghost"
                        disabled={busyId === p.providerId}
                        onClick={() =>
                          void handleSaveProvider(p.providerId, { clearApiKey: true })
                        }
                        className="text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={busyId === p.providerId}
                      onClick={() => void handleTestProvider(p.providerId)}
                    >
                      <Play className="h-3 w-3" />
                      Test
                    </Button>
                  </div>
                )}

                {p.lastTestMessage && (
                  <p className="text-xs text-slate-500">
                    Last test ({p.lastTestStatus}): {p.lastTestMessage}
                  </p>
                )}
              </div>
            );
          })}
        </div>

        {embeddingProviders.length > 0 && (
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-2.5">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Embedding Providers (RAG Vector Chain)
              </h3>
              <p className="text-xs text-slate-500">
                Local embeddings run free by default with zero keys. Paid adapters stay disabled
                until a user or admin provides a key.
              </p>
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              {embeddingProviders.map((ep) => (
                <div
                  key={ep.providerId}
                  className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
                >
                  <div>
                    <p className="font-semibold text-slate-900">{ep.name}</p>
                    <p className="font-mono text-[11px] text-slate-500">{ep.defaultModel}</p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Badge variant={ep.costTier === "free" ? "success" : "secondary"}>
                      {ep.costTier}
                    </Badge>
                    <Badge variant={ep.configured ? "default" : "warning"}>
                      {ep.configured ? "ready" : "key needed"}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {metrics && (
          <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900">
                AI Call Observability (30-Day TTL · Zero Prompt/Key Storage)
              </h3>
              <span className="text-xs text-slate-500">Total calls: {metrics.totalCalls}</span>
            </div>
            {metrics.byProvider.length === 0 ? (
              <p className="text-xs text-slate-500">No AI calls recorded yet.</p>
            ) : (
              <div className="space-y-2">
                {metrics.byProvider.map((row) => {
                  const pct =
                    metrics.totalCalls > 0
                      ? Math.max(6, Math.round((row.calls / metrics.totalCalls) * 100))
                      : 0;
                  return (
                    <div key={row.providerId} className="space-y-1 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-mono font-medium text-slate-800">
                          {row.providerId}
                        </span>
                        <span className="text-slate-500">
                          {row.calls} calls · {row.cached} cached · {row.errors} errors ·{" "}
                          {row.avgLatencyMs}ms avg
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full rounded-full bg-indigo-500"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
            {metrics.byErrorClass.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {metrics.byErrorClass.map((e) => (
                  <Badge key={e.errorClass} variant="warning">
                    {e.errorClass}: {e.count}
                  </Badge>
                ))}
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
