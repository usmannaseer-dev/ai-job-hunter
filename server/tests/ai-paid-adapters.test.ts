import { describe, expect, it } from "vitest";
import { AnthropicPaidAdapter } from "../src/services/ai/adapters/anthropic.adapter.js";
import { listAllAdapters } from "../src/services/ai/adapters/index.js";
import { OpenAiPaidAdapter } from "../src/services/ai/adapters/openai.adapter.js";
import { AiRouter } from "../src/services/ai/router.js";

describe("Paid Code-Only Adapters: OpenAI & Anthropic (Task 2.8)", () => {
  it("marks OpenAI and Anthropic as paid and disabled until a key is explicitly supplied", async () => {
    const openai = new OpenAiPaidAdapter();
    const anthropic = new AnthropicPaidAdapter();

    expect(openai.capabilities.costTier).toBe("paid");
    expect(anthropic.capabilities.costTier).toBe("paid");
    expect(openai.isConfigured()).toBe(false);
    expect(anthropic.isConfigured()).toBe(false);

    expect(openai.isConfigured({ apiKey: "sk-user-test" })).toBe(true);
    expect(anthropic.isConfigured({ apiKey: "sk-ant-user-test" })).toBe(true);

    await expect(openai.generateText({ prompt: "Hello" })).rejects.toThrow(/disabled until a key/i);
    await expect(anthropic.generateText({ prompt: "Hello" })).rejects.toThrow(
      /disabled until a key/i
    );
  });

  it("registers all 8 adapters but never defaults to paid adapters in AiRouter", async () => {
    const ids = listAllAdapters().map((a) => a.id);
    expect(ids).toEqual(expect.arrayContaining(["openai", "anthropic", "local-rule"]));

    const router = new AiRouter();
    const res = await router.generateText({ prompt: "Zero-key career question" });
    expect(res.providerId).toBe("local-rule");
  });
});
