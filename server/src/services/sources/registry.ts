import type { JobSource } from "../../models/Job.js";
import type { JobSourceAdapter, JobSourceHealth } from "./types.js";

const healthStore = new Map<JobSource, JobSourceHealth>();

function ensureHealthEntry(adapter: JobSourceAdapter): JobSourceHealth {
  const existing = healthStore.get(adapter.name);
  if (existing) return existing;
  const fresh: JobSourceHealth = {
    name: adapter.name,
    displayName: adapter.displayName ?? adapter.name,
    attributionUrl: adapter.attributionUrl ?? "",
    requiresAttribution: adapter.requiresAttribution ?? true,
    lastRunAt: null,
    lastStatus: "idle",
    lastCount: 0,
    latencyMs: null,
    lastError: null,
  };
  healthStore.set(adapter.name, fresh);
  return fresh;
}

export function recordSourceSuccess(
  adapter: JobSourceAdapter,
  count: number,
  latencyMs: number
): void {
  const entry = ensureHealthEntry(adapter);
  entry.lastRunAt = new Date().toISOString();
  entry.lastStatus = "ok";
  entry.lastCount = count;
  entry.latencyMs = latencyMs;
  entry.lastError = null;
}

export function recordSourceFailure(
  adapter: JobSourceAdapter,
  error: unknown,
  latencyMs: number
): void {
  const entry = ensureHealthEntry(adapter);
  entry.lastRunAt = new Date().toISOString();
  entry.lastStatus = "error";
  entry.lastCount = 0;
  entry.latencyMs = latencyMs;
  entry.lastError = error instanceof Error ? error.message.slice(0, 180) : "fetch failed";
}

export function listSourceHealth(adapters: JobSourceAdapter[]): JobSourceHealth[] {
  return adapters.map((adapter) => ({ ...ensureHealthEntry(adapter) }));
}

export function resetSourceHealth(): void {
  healthStore.clear();
}
