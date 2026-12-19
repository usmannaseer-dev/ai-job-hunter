import { describe, expect, it } from "vitest";
import {
  CohereEmbeddingAdapter,
  embedTextsWithChain,
  listEmbeddingAdapters,
  OpenAiEmbeddingAdapter,
  VoyageEmbeddingAdapter,
} from "../src/services/rag/embeddings.js";

function cosineSim(a: number[], b: number[]): number {
  let dot = 0;
  for (let i = 0; i < a.length; i++) dot += a[i] * b[i];
  return dot;
}

describe("RAG Embedding Provider Chain (Task R.1)", () => {
  it("lists local, free Gemini, and code-only paid embedding adapters", async () => {
    const adapters = listEmbeddingAdapters();
    const ids = adapters.map((a) => a.id);
    expect(ids).toEqual(
      expect.arrayContaining([
        "local-transformers",
        "gemini-embed",
        "openai-embed",
        "cohere-embed",
        "voyage-embed",
      ])
    );

    // Paid adapters must stay disabled until a key is explicitly provided
    expect(new OpenAiEmbeddingAdapter().isConfigured()).toBe(false);
    expect(new CohereEmbeddingAdapter().isConfigured()).toBe(false);
    expect(new VoyageEmbeddingAdapter().isConfigured()).toBe(false);
    await expect(new CohereEmbeddingAdapter().embed(["hello"])).rejects.toThrow(/disabled until a key/i);
    await expect(new VoyageEmbeddingAdapter().embed(["hello"])).rejects.toThrow(/disabled until a key/i);
  });

  it("embeds locally with zero keys and produces higher similarity for semantically related texts", async () => {
    const res = await embedTextsWithChain([
      "Senior React Next.js TypeScript Frontend Engineer",
      "Lead React TypeScript Next.js UI Developer",
      "Supply Chain Warehouse Logistics Coordinator",
    ]);

    expect(res.providerId).toBe("local-transformers");
    expect(res.dimension).toBe(256);
    expect(res.vectors).toHaveLength(3);

    const simRelated = cosineSim(res.vectors[0], res.vectors[1]);
    const simUnrelated = cosineSim(res.vectors[0], res.vectors[2]);
    expect(simRelated).toBeGreaterThan(simUnrelated);
  });
});
