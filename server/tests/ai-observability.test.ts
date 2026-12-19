import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { env } from "../src/config/env.js";
import { AiCallLog } from "../src/models/AiCallLog.js";
import { seedAdminFromEnv } from "../src/services/adminSeed.service.js";
import { RuleBasedLocalAdapter } from "../src/services/ai/adapters/ruleBased.adapter.js";
import { AiRouter } from "../src/services/ai/router.js";
import { generateValidatedJson, type AiProviderAdapter } from "../src/services/ai/types.js";
import { HttpError } from "../src/utils/HttpError.js";
import { clearMemoryMongo, startMemoryMongo, stopMemoryMongo } from "./setup/mongo.js";

describe("AI Call Observability & Admin Usage/Error Metrics (Task 2.9)", () => {
  const app = createApp();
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

  it("logs provider latency/errors without prompt content or keys and aggregates /api/admin/ai-metrics", async () => {
    const failingGroq: AiProviderAdapter = {
      id: "groq",
      name: "Failing Groq",
      docsUrl: "https://example.com",
      defaultFastModel: "groq-fast",
      defaultStrongModel: "groq-strong",
      capabilities: {
        maxInputTokens: 4096,
        supportsJSON: true,
        supportsStreaming: false,
        supportsEmbeddings: false,
        costTier: "free",
      },
      isConfigured: () => true,
      async generateText() {
        throw new HttpError(429, "Rate limit exceeded");
      },
      async generateJSON(req) {
        return generateValidatedJson(this, req);
      },
      async *stream() {
        yield "";
      },
    };

    const router = new AiRouter([failingGroq, new RuleBasedLocalAdapter()]);
    const secretPrompt = "PRIVATE_CV_SECRET_TEXT_DO_NOT_LOG";
    await router.generateText({ prompt: secretPrompt, task: "coach" }, { retryBaseDelayMs: 1 });

    // Wait briefly for fire-and-forget observability writes
    await new Promise((r) => setTimeout(r, 150));

    const logs = await AiCallLog.find({}).lean();
    expect(logs.length).toBeGreaterThanOrEqual(2);
    expect(JSON.stringify(logs)).not.toContain(secretPrompt);

    const groqErr = logs.find((l) => l.providerId === "groq" && l.status === "error");
    expect(groqErr?.errorClass).toBe("rate_limit");

    const localOk = logs.find((l) => l.providerId === "local-rule" && l.status === "ok");
    expect(localOk).toBeDefined();

    // Admin metrics endpoint returns aggregated stats
    await seedAdminFromEnv({
      email: "metrics-admin@example.com",
      password: "AdminPassword123!",
    });
    const agent = request.agent(app);
    await agent.post("/api/auth/login").send({
      email: "metrics-admin@example.com",
      password: "AdminPassword123!",
    });

    const metricsRes = await agent.get("/api/admin/ai-metrics");
    expect(metricsRes.status).toBe(200);
    expect(metricsRes.body.totalCalls).toBeGreaterThanOrEqual(2);
    expect(metricsRes.body.byErrorClass).toEqual(
      expect.arrayContaining([{ errorClass: "rate_limit", count: 1 }])
    );
  });
});
