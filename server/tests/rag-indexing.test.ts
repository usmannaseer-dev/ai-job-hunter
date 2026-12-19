import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { RagChunk } from "../src/models/RagChunk.js";
import { RagDocument } from "../src/models/RagDocument.js";
import { reindexStaleDocuments } from "../src/services/rag/indexer.js";
import { resetJobSourceAdapters, runJobScan, setJobSourceAdapters } from "../src/services/scan.service.js";
import { extractCsrfToken } from "./setup/csrf.js";
import { clearMemoryMongo, startMemoryMongo, stopMemoryMongo } from "./setup/mongo.js";

describe("RAG Indexing on CV Upload, Job Sync, Re-Index & Delete-My-CV (Task R.3)", () => {
  const app = createApp();

  beforeAll(async () => {
    await startMemoryMongo();
  });

  beforeEach(async () => {
    await clearMemoryMongo();
    resetJobSourceAdapters();
  });

  afterAll(async () => {
    resetJobSourceAdapters();
    await stopMemoryMongo();
  });

  it("indexes CV on upload, removes only that user's vectors on DELETE /api/profile/resume, indexes jobs on sync, and re-indexes stale models", async () => {
    const alice = request.agent(app);
    const regA = await alice.post("/api/auth/register").send({
      email: "rag-alice@example.com",
      password: "Password123!",
      name: "Alice RAG",
    });
    alice.set("X-CSRF-Token", extractCsrfToken(regA));
    const aliceId = regA.body.user.id as string;

    const bob = request.agent(app);
    const regB = await bob.post("/api/auth/register").send({
      email: "rag-bob@example.com",
      password: "Password123!",
      name: "Bob RAG",
    });
    bob.set("X-CSRF-Token", extractCsrfToken(regB));
    const bobId = regB.body.user.id as string;

    // Upload CVs for Alice & Bob
    await alice
      .post("/api/profile/resume")
      .attach("resume", Buffer.from("EXPERIENCE\nBuilt Next.js 15 and Node.js Express APIs."), {
        filename: "alice.txt",
        contentType: "text/plain",
      });
    await bob
      .post("/api/profile/resume")
      .attach("resume", Buffer.from("EXPERIENCE\nBuilt Python ML pipelines with PostgreSQL."), {
        filename: "bob.txt",
        contentType: "text/plain",
      });

    expect(await RagDocument.countDocuments({ ownerId: aliceId, sourceType: "cv" })).toBe(1);
    expect(await RagChunk.countDocuments({ ownerId: aliceId, sourceType: "cv" })).toBeGreaterThanOrEqual(1);
    expect(await RagChunk.countDocuments({ ownerId: bobId, sourceType: "cv" })).toBeGreaterThanOrEqual(1);

    // Alice deletes her CV -> Alice's vectors removed, Bob's remain untouched
    const delRes = await alice.delete("/api/profile/resume");
    expect(delRes.status).toBe(200);
    expect(await RagDocument.countDocuments({ ownerId: aliceId, sourceType: "cv" })).toBe(0);
    expect(await RagChunk.countDocuments({ ownerId: aliceId, sourceType: "cv" })).toBe(0);
    expect(await RagChunk.countDocuments({ ownerId: bobId, sourceType: "cv" })).toBeGreaterThanOrEqual(1);

    // Job sync indexes jobs with 30-day TTL expiresAt
    setJobSourceAdapters([
      {
        name: "remotive",
        async fetchJobs() {
          return [
            {
              source: "remotive",
              externalId: "rag-job-1",
              title: "Senior TypeScript Engineer",
              company: "VectorCorp",
              location: "Worldwide",
              isRemote: true,
              tags: ["TypeScript", "React", "Node.js"],
              description: "Build distributed TypeScript microservices and React dashboards.",
              url: "https://example.com/rag-job-1",
              postedAt: new Date(),
            },
          ];
        },
      },
    ]);

    await runJobScan("manual");
    const jobDoc = await RagDocument.findOne({ sourceType: "job" }).lean();
    expect(jobDoc).not.toBeNull();
    expect(jobDoc?.expiresAt).toBeDefined();

    // Simulate model change -> reindexStaleDocuments updates stale documents
    await RagDocument.updateMany({}, { $set: { embeddingModel: "legacy-old-model-v0" } });
    const reindexed = await reindexStaleDocuments("local-ngram-256d-v1");
    expect(reindexed.reindexedCount).toBeGreaterThanOrEqual(2);
    const updatedDoc = await RagDocument.findById(jobDoc!._id).lean();
    expect(updatedDoc?.embeddingModel).toBe("local-ngram-256d-v1");
  });
});
