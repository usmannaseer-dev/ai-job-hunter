import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { z } from "zod";
import { env } from "../src/config/env.js";
import { RuleBasedLocalAdapter } from "../src/services/ai/adapters/ruleBased.adapter.js";
import { AiRouter } from "../src/services/ai/router.js";
import { generateValidatedJson, type AiProviderAdapter } from "../src/services/ai/types.js";
import { HttpError } from "../src/utils/HttpError.js";
import { clearMemoryMongo, startMemoryMongo, stopMemoryMongo } from "./setup/mongo.js";

function createMockAdapter(
  id: "gemini" | "groq",
  behavior: () => Promise<string>
): AiProviderAdapter {
  return {
    id,
    name: `Mock ${id}`,
    docsUrl: "https://example.com",
    defaultFastModel: `${id}-fast`,
    defaultStrongModel: `${id}-strong`,
    capabilities: {
      maxInputTokens: 8192,
      supportsJSON: true,
      supportsStreaming: true,
      supportsEmbeddings: false,
      costTier: "free",
    },
    isConfigured: () => true,
    async generateText() {
      const text = await behavior();
      return { text, providerId: id, model: `${id}-strong`, latencyMs: 5 };
    },
    async generateJSON(req) {
      return generateValidatedJson(this, req);
    },
    async *stream() {
      yield await behavior();
    },
  };
}

describe("AI Router: Fallback Chain, Circuit Breaker, TTL Cache & Kill Switch (Task 2.3)", () => {
  const originalHostMode = env.HOST_AI_MODE;

  beforeAll(async () => {
    await startMemoryMongo();
  });

  beforeEach(async () => {
    await clearMemoryMongo();
    env.HOST_AI_MODE = "limited";
  });

  afterAll(async () => {
    env.HOST_AI_MODE = originalHostMode;
    await stopMemoryMongo();
  });

  it("fails over from failing primary provider to secondary free provider and caches response in MongoDB", async () => {
    let groqCalls = 0;
    const failingGemini = createMockAdapter("gemini", async () => {
      throw new HttpError(429, "Rate limited");
    });
    const workingGroq = createMockAdapter("groq", async () => {
      groqCalls += 1;
      return '{"answer": "ok-from-groq"}';
    });

    const router = new AiRouter([failingGemini, workingGroq, new RuleBasedLocalAdapter()]);
    const schema = z.object({ answer: z.string() });

    const first = await router.generateJSON(
      { prompt: "Test caching", schema },
      { cacheTtlSeconds: 300, retryBaseDelayMs: 5 }
    );
    expect(first.providerId).toBe("groq");
    expect(first.data.answer).toBe("ok-from-groq");
    expect(first.cached).toBeUndefined();
    expect(groqCalls).toBe(1);

    // Second identical call is served from MongoDB TTL cache with zero provider calls
    const second = await router.generateJSON(
      { prompt: "Test caching", schema },
      { cacheTtlSeconds: 300, retryBaseDelayMs: 5 }
    );
    expect(second.cached).toBe(true);
    expect(second.data.answer).toBe("ok-from-groq");
    expect(groqCalls).toBe(1);
  });

  it("opens circuit breaker after 3 failures and falls back cleanly to zero-key local-rule", async () => {
    let geminiAttempts = 0;
    const alwaysFailingGemini = createMockAdapter("gemini", async () => {
      geminiAttempts += 1;
      throw new HttpError(502, "Upstream down");
    });

    const router = new AiRouter([alwaysFailingGemini, new RuleBasedLocalAdapter()]);

    for (let i = 0; i < 3; i++) {
      const res = await router.generateText(
        { prompt: `Attempt ${i}` },
        { retryBaseDelayMs: 1 }
      );
      expect(res.providerId).toBe("local-rule");
    }

    const attemptsBeforeOpen = geminiAttempts;
    const status = router.getHealthStatus();
    const geminiHealth = status.providers.find((p) => p.id === "gemini");
    expect(geminiHealth?.circuitState).toBe("open");

    // 4th call skips gemini immediately because its circuit is open
    const fourth = await router.generateText({ prompt: "Attempt 4" }, { retryBaseDelayMs: 1 });
    expect(fourth.providerId).toBe("local-rule");
    expect(geminiAttempts).toBe(attemptsBeforeOpen);
  });

  it("enforces global kill switch by bypassing all external providers and using local-rule", async () => {
    let externalCalls = 0;
    const healthyGemini = createMockAdapter("gemini", async () => {
      externalCalls += 1;
      return "External reply";
    });

    const router = new AiRouter([healthyGemini, new RuleBasedLocalAdapter()]);
    router.setKillSwitch(true);

    const res = await router.generateText({ prompt: "Should stay local" });
    expect(res.providerId).toBe("local-rule");
    expect(externalCalls).toBe(0);
  });
});
