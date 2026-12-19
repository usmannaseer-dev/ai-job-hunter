import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { Job } from "../src/models/Job.js";
import { indexJobDocument } from "../src/services/rag/indexer.js";
import { clearMemoryMongo, startMemoryMongo, stopMemoryMongo } from "./setup/mongo.js";

describe("Semantic Job Search & 'Jobs Like This' Recommendations (Task R.6)", () => {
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

  it("ranks semantically matching jobs and returns similar jobs excluding the source job", async () => {
    const agent = request.agent(app);
    await agent.post("/api/auth/register").send({
      email: "semantic@example.com",
      password: "Password123!",
      name: "Semantic Tester",
    });

    const [reactJob, nextJob, rustJob] = await Job.create([
      {
        source: "remotive",
        externalId: "sem-1",
        fingerprint: "fp-sem-1",
        title: "Senior React & TypeScript UI Engineer",
        company: "FrontendLabs",
        location: "Worldwide",
        tags: ["React", "TypeScript", "Next.js", "Tailwind CSS"],
        description: "Build high-performance Next.js App Router and React 19 interfaces.",
        url: "https://example.com/sem-1",
      },
      {
        source: "jobicy",
        externalId: "sem-2",
        fingerprint: "fp-sem-2",
        title: "Lead Next.js Full Stack Engineer",
        company: "WebScale",
        location: "EMEA",
        tags: ["Next.js", "React", "Node.js", "TypeScript"],
        description: "Architect React 19 frontends and Node.js TypeScript APIs.",
        url: "https://example.com/sem-2",
      },
      {
        source: "himalayas",
        externalId: "sem-3",
        fingerprint: "fp-sem-3",
        title: "Embedded Rust Firmware Engineer",
        company: "SiliconIoT",
        location: "US",
        tags: ["Rust", "C++", "Embedded"],
        description: "Write bare-metal RTOS firmware drivers in Rust for microcontrollers.",
        url: "https://example.com/sem-3",
      },
    ]);

    await Promise.all([
      indexJobDocument(reactJob),
      indexJobDocument(nextJob),
      indexJobDocument(rustJob),
    ]);

    const searchRes = await agent.get(
      "/api/jobs/semantic-search?q=Next.js%20React%20TypeScript%20frontend"
    );
    expect(searchRes.status).toBe(200);
    expect(searchRes.body.results.length).toBeGreaterThanOrEqual(2);
    expect(["Senior React & TypeScript UI Engineer", "Lead Next.js Full Stack Engineer"]).toContain(
      searchRes.body.results[0].job.title
    );

    const similarRes = await agent.get(`/api/jobs/${String(reactJob._id)}/similar?limit=2`);
    expect(similarRes.status).toBe(200);
    expect(similarRes.body.similar.length).toBeGreaterThanOrEqual(1);
    const similarIds = similarRes.body.similar.map((s: { job: { id: string } }) => s.job.id);
    expect(similarIds).not.toContain(String(reactJob._id));
    expect(similarRes.body.similar[0].job.title).toBe("Lead Next.js Full Stack Engineer");
  });
});
