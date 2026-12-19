import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { User } from "../src/models/User.js";
import { RuleBasedLocalAdapter } from "../src/services/ai/adapters/ruleBased.adapter.js";
import { AiRouter } from "../src/services/ai/router.js";
import { generateValidatedJson, type AiProviderAdapter } from "../src/services/ai/types.js";
import { extractCsrfToken } from "./setup/csrf.js";
import { clearMemoryMongo, startMemoryMongo, stopMemoryMongo } from "./setup/mongo.js";

describe("User Personal AI Keys & External CV Consent Settings (Task 2.5)", () => {
  const app = createApp();

  beforeAll(async () => {
    await startMemoryMongo();
  });

  beforeEach(async () => {
    await clearMemoryMongo();
  });

  afterAll(async () => {
    await stopMemoryMongo();
  });

  it("saves/deletes encrypted multi-provider personal keys, stores consent, and enforces localOnlyAiMode in router", async () => {
    const agent = request.agent(app);
    const reg = await agent.post("/api/auth/register").send({
      email: "consent@example.com",
      password: "Password123!",
      name: "Consent Tester",
    });
    agent.set("X-CSRF-Token", extractCsrfToken(reg));
    const userId = reg.body.user.id as string;

    // Default consent is false (privacy-first)
    expect(reg.body.user.aiExternalConsent).toBe(false);
    expect(reg.body.user.localOnlyAiMode).toBe(false);

    // Save personal Groq key
    const rawKey = "gsk_personal_secret_9876543210wxyz";
    const saveKey = await agent
      .put("/api/profile/ai-keys/groq")
      .send({ apiKey: rawKey });
    expect(saveKey.status).toBe(200);
    expect(saveKey.body.user.personalAiKeys).toEqual([
      { providerId: "groq", keyMask: "gsk_••••wxyz" },
    ]);
    expect(JSON.stringify(saveKey.body)).not.toContain(rawKey);

    // Enable consent + localOnlyAiMode
    const patch = await agent.patch("/api/profile").send({
      aiExternalConsent: true,
      localOnlyAiMode: true,
    });
    expect(patch.status).toBe(200);
    expect(patch.body.user.aiExternalConsent).toBe(true);
    expect(patch.body.user.localOnlyAiMode).toBe(true);

    // Router must strictly stay local-rule when user.localOnlyAiMode is true
    const dbUser = await User.findById(userId);
    let externalCalls = 0;
    const mockGroq: AiProviderAdapter = {
      id: "groq",
      name: "Mock Groq",
      docsUrl: "https://example.com",
      defaultFastModel: "mock",
      defaultStrongModel: "mock",
      capabilities: {
        maxInputTokens: 4096,
        supportsJSON: true,
        supportsStreaming: false,
        supportsEmbeddings: false,
        costTier: "free",
      },
      isConfigured: () => true,
      async generateText() {
        externalCalls += 1;
        return { text: "external", providerId: "groq", model: "mock", latencyMs: 1 };
      },
      async generateJSON(req) {
        return generateValidatedJson(this, req);
      },
      async *stream() {
        yield "external";
      },
    };

    const router = new AiRouter([mockGroq, new RuleBasedLocalAdapter()]);
    const routed = await router.generateText({ prompt: "Check privacy" }, { user: dbUser! });
    expect(routed.providerId).toBe("local-rule");
    expect(externalCalls).toBe(0);

    // Delete personal key
    const delRes = await agent.delete("/api/profile/ai-keys/groq");
    expect(delRes.status).toBe(200);
    expect(delRes.body.user.personalAiKeys).toEqual([]);
  });
});
