import { HttpError } from "../../utils/HttpError.js";
import type { AiProviderId } from "./types.js";

export type CircuitState = "closed" | "open" | "half-open";

interface ProviderBreakerState {
  failures: number;
  openedAt: number | null;
  lastError?: string;
}

export class CircuitBreakerRegistry {
  private readonly states = new Map<AiProviderId, ProviderBreakerState>();

  constructor(
    private readonly failureThreshold = 3,
    private readonly cooldownMs = 60_000
  ) {}

  getState(providerId: AiProviderId): CircuitState {
    const entry = this.states.get(providerId);
    if (!entry || entry.openedAt === null) return "closed";
    if (Date.now() - entry.openedAt >= this.cooldownMs) {
      return "half-open";
    }
    return "open";
  }

  canAttempt(providerId: AiProviderId): boolean {
    return this.getState(providerId) !== "open";
  }

  recordSuccess(providerId: AiProviderId): void {
    this.states.set(providerId, { failures: 0, openedAt: null });
  }

  recordFailure(providerId: AiProviderId, error: unknown): void {
    const current = this.states.get(providerId) ?? { failures: 0, openedAt: null };
    const failures = current.failures + 1;
    const openedAt = failures >= this.failureThreshold ? Date.now() : current.openedAt;
    this.states.set(providerId, {
      failures,
      openedAt,
      lastError: error instanceof Error ? error.message.slice(0, 160) : "Unknown error",
    });
  }

  snapshot(): Record<string, { state: CircuitState; failures: number; lastError?: string }> {
    const out: Record<string, { state: CircuitState; failures: number; lastError?: string }> = {};
    for (const [id, entry] of this.states.entries()) {
      out[id] = {
        state: this.getState(id),
        failures: entry.failures,
        lastError: entry.lastError,
      };
    }
    return out;
  }

  reset(): void {
    this.states.clear();
  }
}

export function isRetryableProviderError(err: unknown): boolean {
  if (err instanceof HttpError) {
    return err.statusCode === 429 || err.statusCode >= 500;
  }
  if (err instanceof Error) {
    const msg = err.message.toLowerCase();
    return (
      msg.includes("429") ||
      msg.includes("rate limit") ||
      msg.includes("timeout") ||
      msg.includes("aborted") ||
      msg.includes("econnreset") ||
      msg.includes("502") ||
      msg.includes("503") ||
      msg.includes("504")
    );
  }
  return false;
}

export async function withExponentialBackoff<T>(
  fn: () => Promise<T>,
  options?: { maxRetries?: number; baseDelayMs?: number }
): Promise<T> {
  const maxRetries = options?.maxRetries ?? 2;
  const baseDelayMs = options?.baseDelayMs ?? 150;

  let attempt = 0;
  while (true) {
    try {
      return await fn();
    } catch (err) {
      if (attempt >= maxRetries || !isRetryableProviderError(err)) {
        throw err;
      }
      const delayMs = baseDelayMs * Math.pow(2, attempt);
      attempt += 1;
      await new Promise((resolve) => setTimeout(resolve, delayMs));
    }
  }
}
