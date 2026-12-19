import mongoose from "mongoose";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { indexUserCv } from "../src/services/rag/indexer.js";
import { hybridRetrieve } from "../src/services/rag/retrieval.js";
import { clearMemoryMongo, startMemoryMongo, stopMemoryMongo } from "./setup/mongo.js";

describe("RAG Hybrid Retrieval (RRF + MMR) & Per-User Isolation (Task R.4)", () => {
  beforeAll(async () => {
    await startMemoryMongo();
  });

  beforeEach(async () => {
    await clearMemoryMongo();
  });

  afterAll(async () => {
    await stopMemoryMongo();
  });

  it("strictly enforces ownerId isolation so User A can never retrieve User B's CV chunks", async () => {
    const userA = new mongoose.Types.ObjectId().toString();
    const userB = new mongoose.Types.ObjectId().toString();

    await indexUserCv(
      userA,
      "EXPERIENCE\nArchitected Kubernetes clusters and Go microservices on GCP.",
      "alice-cv.pdf"
    );
    await indexUserCv(
      userB,
      "EXPERIENCE\nBuilt Shopify Liquid storefronts and WordPress WooCommerce plugins.",
      "bob-cv.pdf"
    );

    // User A searches specifically for User B's unique keywords ("Shopify WordPress")
    const resultsForA = await hybridRetrieve({
      query: "Shopify Liquid WordPress WooCommerce",
      sourceTypes: ["cv"],
      ownerId: userA,
      topK: 5,
    });

    expect(resultsForA.length).toBeGreaterThan(0);
    for (const chunk of resultsForA) {
      expect(chunk.ownerId).toBe(userA);
      expect(chunk.text).not.toContain("Shopify");
      expect(chunk.text).not.toContain("WordPress");
    }

    // Missing ownerId for private sourceType must throw 400
    await expect(
      hybridRetrieve({ query: "Shopify", sourceTypes: ["cv"], topK: 5 })
    ).rejects.toThrow(/ownerId is required/i);
  });

  it("ranks relevant chunks highest via hybrid RRF and diversifies results with MMR", async () => {
    const userId = new mongoose.Types.ObjectId().toString();
    const cv = [
      "SUMMARY",
      "Senior TypeScript and React 19 engineer focused on Next.js App Router performance.",
      "",
      "EXPERIENCE",
      "Led Next.js 15 migration reducing Core Web Vitals LCP by 45% across 200k monthly users.",
      "",
      "PROJECTS",
      "Built MongoDB Atlas M0 vector search pipeline with hybrid RRF and MMR reranking.",
      "",
      "EDUCATION",
      "B.S. in Computer Science, focus on distributed databases.",
    ].join("\n");

    await indexUserCv(userId, cv, "senior-cv.pdf");

    const results = await hybridRetrieve({
      query: "Next.js 15 Core Web Vitals React performance",
      sourceTypes: ["cv"],
      ownerId: userId,
      topK: 3,
    });

    expect(results.length).toBeGreaterThanOrEqual(2);
    expect(results[0].text).toMatch(/Next\.js|React/i);
    expect(results[0].rrfScore).toBeGreaterThan(0);
  });
});
