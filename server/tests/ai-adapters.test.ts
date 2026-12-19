import { describe, expect, it } from "vitest";
import { z } from "zod";
import { listFreeAdapters } from "../src/services/ai/adapters/index.js";
import { OpenRouterFreeAdapter } from "../src/services/ai/adapters/openrouter.adapter.js";
import { RuleBasedLocalAdapter } from "../src/services/ai/adapters/ruleBased.adapter.js";
import { generateValidatedJson, type AiProviderAdapter } from "../src/services/ai/types.js";

describe("AI Provider Interface & Free Adapters (Task 2.2)", () => {
  it("registers all 6 free-tier adapters with capabilities and free costTier", () => {
    const adapters = listFreeAdapters();
    const ids = adapters.map((a) => a.id);
    expect(ids).toEqual(
      expect.arrayContaining([
        "gemini",
        "groq",
        "openrouter",
        "cloudflare",
        "huggingface",
        "local-rule",
      ])
    );
    for (const adapter of adapters) {
      expect(adapter.capabilities.costTier).toBe("free");
      expect(adapter.docsUrl).toMatch(/^https:\/\//);
    }
  });

  it("enforces ':free' model suffix on OpenRouterFreeAdapter", async () => {
    const openrouter = new OpenRouterFreeAdapter();
    await expect(
      openrouter.generateText(
        { prompt: "Hello" },
        { apiKey: "test-key", model: "openai/gpt-4o" }
      )
    ).rejects.toThrow(/free/i);
  });

  it("supports zero-key RuleBasedLocalAdapter for match JSON, bullets, interview prep, streaming, and embeddings", async () => {
    const local = new RuleBasedLocalAdapter();
    expect(local.isConfigured()).toBe(true);

    const matchSchema = z.object({
      score: z.number().min(0).max(100),
      matchedSkills: z.array(z.string()),
      missingSkills: z.array(z.string()),
      summary: z.string(),
      tailoredPitch: z.string(),
    });

    const matchRes = await local.generateJSON({
      prompt: "Match candidate against React, Next.js, Node.js, Go",
      schema: matchSchema,
      metadata: {
        ruleMode: "match",
        candidateSkills: ["React", "Next.js", "Node.js", "TypeScript"],
        jobSkills: ["React", "Next.js", "Go"],
      },
    });
    expect(matchRes.providerId).toBe("local-rule");
    expect(matchRes.data.matchedSkills).toEqual(["React", "Next.js"]);
    expect(matchRes.data.missingSkills).toEqual(["Go"]);
    expect(matchRes.data.score).toBeGreaterThanOrEqual(50);

    const bulletSchema = z.object({
      bullets: z.array(z.string()).min(1),
      keywordsUsed: z.array(z.string()),
    });
    const bulletRes = await local.generateJSON({
      prompt: "Tailor bullets",
      schema: bulletSchema,
      metadata: {
        ruleMode: "bullets",
        jobTitle: "Senior Full Stack Engineer",
        candidateSkills: ["React", "Node.js"],
        jobSkills: ["React", "Node.js"],
      },
    });
    expect(bulletRes.data.bullets.length).toBeGreaterThanOrEqual(3);

    let streamed = "";
    for await (const chunk of local.stream({ prompt: "Career advice for React and Node.js" })) {
      streamed += chunk;
    }
    expect(streamed).toContain("Local Zero-Key Mode");

    const emb = await local.embed(["Senior React Engineer", "Node.js Backend Engineer"]);
    expect(emb.vectors).toHaveLength(2);
    expect(emb.dimension).toBe(128);
    expect(emb.vectors[0]).toHaveLength(128);
  });

  it("retries once and repairs invalid JSON in generateValidatedJson", async () => {
    let calls = 0;
    const flakyAdapter: AiProviderAdapter = {
      id: "groq",
      name: "Flaky Mock",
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
        calls += 1;
        return {
          text: calls === 1 ? "not valid json {" : '{"ok": true, "score": 92}',
          providerId: "groq",
          model: "mock",
          latencyMs: 5,
        };
      },
      async generateJSON(req) {
        return generateValidatedJson(this, req);
      },
      async *stream() {
        yield "ok";
      },
    };

    const schema = z.object({ ok: z.boolean(), score: z.number() });
    const res = await flakyAdapter.generateJSON({ prompt: "test", schema });
    expect(calls).toBe(2);
    expect(res.data).toEqual({ ok: true, score: 92 });
  });
});
