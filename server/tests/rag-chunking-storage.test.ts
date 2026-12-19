import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { RagChunk } from "../src/models/RagChunk.js";
import { RagDocument } from "../src/models/RagDocument.js";
import { chunkDocumentText } from "../src/services/rag/chunker.js";
import { embedTextsWithChain } from "../src/services/rag/embeddings.js";
import { getRagStorageBudgetReport } from "../src/services/rag/storageBudget.js";
import { clearMemoryMongo, startMemoryMongo, stopMemoryMongo } from "./setup/mongo.js";

describe("RAG Chunking Pipeline, Schema & Atlas M0 Storage Budget (Task R.2)", () => {
  beforeAll(async () => {
    await startMemoryMongo();
  });

  beforeEach(async () => {
    await clearMemoryMongo();
  });

  afterAll(async () => {
    await stopMemoryMongo();
  });

  it("splits CV text on headings with overlap and caps chunk counts", () => {
    const cv = [
      "SUMMARY",
      "Senior Software Engineer with 8 years building React, Next.js, and Node.js systems.",
      "",
      "EXPERIENCE",
      "- Architected an Express 5 MVC API with MongoDB Atlas M0 TTL indexes.",
      "- Built streaming SSE career coaching and multi-board job deduplication.",
      "",
      "SKILLS",
      "TypeScript, React, Next.js, Node.js, MongoDB, Docker, AWS.",
    ].join("\n");

    const chunks = chunkDocumentText(cv, { targetTokens: 60, overlapTokens: 10, maxChunks: 10 });
    expect(chunks.length).toBeGreaterThanOrEqual(3);
    expect(chunks[0].section).toBe("SUMMARY");
    expect(chunks.some((c) => c.section === "EXPERIENCE")).toBe(true);
    expect(chunks.some((c) => c.section === "SKILLS")).toBe(true);
  });

  it("stores documents/chunks with modelId + dimension and reports Atlas M0 storage budget", async () => {
    const texts = ["Senior React TypeScript experience", "Node.js Express MongoDB backend"];
    const embedded = await embedTextsWithChain(texts);

    const doc = await RagDocument.create({
      ownerId: null,
      sourceType: "kb",
      sourceId: "guide-1",
      title: "Interview Guide",
      embeddingModel: embedded.modelId,
      embeddingDim: embedded.dimension,
      chunkCount: texts.length,
    });

    await RagChunk.insertMany(
      texts.map((text, idx) => ({
        ownerId: null,
        documentId: doc._id,
        sourceType: "kb",
        sourceId: "guide-1",
        chunkIndex: idx,
        text,
        embedding: embedded.vectors[idx],
        embeddingModel: embedded.modelId,
        embeddingDim: embedded.dimension,
        tokens: 10,
      }))
    );

    const report = await getRagStorageBudgetReport();
    expect(report.totalDocuments).toBe(1);
    expect(report.totalChunks).toBe(2);
    expect(report.atlasM0LimitMb).toBe(512);
    expect(report.withinBudget).toBe(true);
    expect(report.estimatedTotalBytes).toBeGreaterThan(0);
  });
});
