import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { loadAndIndexKnowledgeBase } from "../src/services/rag/kbLoader.js";
import { hybridRetrieve } from "../src/services/rag/retrieval.js";
import { clearMemoryMongo, startMemoryMongo, stopMemoryMongo } from "./setup/mongo.js";

describe("Curated Knowledge Base (/content/kb) Indexing & Retrieval (Task R.7)", () => {
  beforeAll(async () => {
    await startMemoryMongo();
  });

  beforeEach(async () => {
    await clearMemoryMongo();
  });

  afterAll(async () => {
    await stopMemoryMongo();
  });

  it("loads and indexes all markdown guides from /content/kb and retrieves the right guide", async () => {
    const summary = await loadAndIndexKnowledgeBase();
    expect(summary.indexedFiles).toBeGreaterThanOrEqual(4);
    expect(summary.slugs).toEqual(
      expect.arrayContaining([
        "ats-resume-guide",
        "behavioral-star-framework",
        "remote-salary-negotiation",
        "system-design-interview",
      ])
    );
    expect(summary.totalChunks).toBeGreaterThanOrEqual(4);

    const starHits = await hybridRetrieve({
      query: "STAR behavioral interview situation task action result",
      sourceTypes: ["kb"],
      topK: 3,
    });
    expect(starHits.length).toBeGreaterThan(0);
    expect(starHits[0].sourceId).toBe("behavioral-star-framework");

    const salaryHits = await hybridRetrieve({
      query: "remote salary negotiation counter offer equity",
      sourceTypes: ["kb"],
      topK: 3,
    });
    expect(salaryHits.length).toBeGreaterThan(0);
    expect(salaryHits[0].sourceId).toBe("remote-salary-negotiation");
  });
});
