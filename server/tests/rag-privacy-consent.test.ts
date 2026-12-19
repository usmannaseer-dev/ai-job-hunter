import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { env } from "../src/config/env.js";
import { User } from "../src/models/User.js";
import { RuleBasedLocalAdapter } from "../src/services/ai/adapters/ruleBased.adapter.js";
import { AiRouter } from "../src/services/ai/router.js";
import { generateValidatedJson, type AiProviderAdapter } from "../src/services/ai/types.js";
import { clearMemoryMongo, startMemoryMongo, stopMemoryMongo } from "./setup/mongo.js";

describe("Local-Only Privacy Mode & External CV Consent Gate (Task R.9)", () => {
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

  it("blocks external AI calls when containsCvData=true without explicit consent, then allows after consent", async () => {
    let externalCalls = 0;
    const externalAdapter: AiProviderAdapter = {
      id: "groq",
      name: "Mock External",
      docsUrl: "https://example.com",
      defaultFastModel: "mock-fast",
      defaultStrongModel: "mock-strong",
      capabilities: {
        maxInputTokens: 8192,
        supportsJSON: true,
        supportsStreaming: false,
        supportsEmbeddings: false,
        costTier: "free",
      },
      isConfigured: () => true,
      async generateText() {
        externalCalls += 1;
        return { text: "external-ok", providerId: "groq", model: "mock-strong", latencyMs: 2 };
      },
      async generateJSON(req) {
        return generateValidatedJson(this, req);
      },
      async *stream() {
        yield "external-ok";
      },
    };

    const user = await User.create({
      email: "privacy-gate@example.com",
      passwordHash: "$2b$04$dummyhashdummyhashdummyhashdummyhashdummyhashdummyha",
      name: "Privacy User",
      aiExternalConsent: false,
      localOnlyAiMode: false,
    });

    const router = new AiRouter([externalAdapter, new RuleBasedLocalAdapter()]);

    // Without consent, CV requests MUST stay 100% local
    const blockedRes = await router.generateText(
      { prompt: "Tailor my CV" },
      { user, containsCvData: true }
    );
    expect(blockedRes.providerId).toBe("local-rule");
    expect(externalCalls).toBe(0);

    // After granting consent, external provider is permitted
    user.aiExternalConsent = true;
    await user.save();

    const allowedRes = await router.generateText(
      { prompt: "Tailor my CV" },
      { user, containsCvData: true }
    );
    expect(allowedRes.providerId).toBe("groq");
    expect(externalCalls).toBe(1);

    // Enabling localOnlyAiMode overrides consent and forces local-rule again
    user.localOnlyAiMode = true;
    await user.save();

    const localAgain = await router.generateText(
      { prompt: "Tailor my CV" },
      { user, containsCvData: true }
    );
    expect(localAgain.providerId).toBe("local-rule");
    expect(externalCalls).toBe(1);
  });
});
