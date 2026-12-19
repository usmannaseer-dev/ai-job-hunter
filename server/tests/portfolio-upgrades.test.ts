import request from "supertest";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { env } from "../src/config/env.js";
import { resetMatchScorer, setMatchScorer } from "../src/services/aiMatch.service.js";
import {
  resetBulletTailor,
  resetInterviewPrepGenerator,
  setBulletTailor,
  setInterviewPrepGenerator,
} from "../src/services/careerAi.service.js";
import { resetJobPageFetcher, setJobPageFetcher } from "../src/services/jobImport.service.js";
import { extractCsrfToken } from "./setup/csrf.js";
import { clearMemoryMongo, startMemoryMongo, stopMemoryMongo } from "./setup/mongo.js";

describe("Senior Portfolio Upgrades (Demo, URL Import, ATS Bullets, Interview Prep)", () => {
  const app = createApp();

  beforeAll(async () => {
    await startMemoryMongo();
  });

  beforeEach(async () => {
    await clearMemoryMongo();
    env.HOST_AI_MODE = "limited";
    env.GEMINI_TEXT_MODEL = "mock-text";
    env.GEMINI_FAST_MODEL = "mock-fast";

    setMatchScorer(async () => ({
      score: 90,
      matchedSkills: ["React", "Next.js", "TypeScript"],
      missingSkills: ["Go"],
      summary: "Strong fit.",
      tailoredPitch: "Lead with Next.js 15 & Node.js.",
    }));

    setJobPageFetcher(
      async () =>
        "<html><head><title>Principal TypeScript Engineer at StripeDemo</title></head><body><h1>Principal TypeScript Engineer at StripeDemo</h1><p>Remote in Europe / EMEA. Skills: React, Next.js, Node.js, TypeScript. $160k - $200k.</p></body></html>"
    );

    setBulletTailor(async () => ({
      bullets: [
        "Architected Next.js 15 & Node.js MVC monorepo reducing API p95 latency by 35%.",
        "Implemented SHA-256 cross-board deduplication and MongoDB TTL indexes.",
      ],
      keywordsUsed: ["Next.js", "Node.js", "TypeScript"],
    }));

    setInterviewPrepGenerator(async () => ({
      summary: "Focus on distributed API design and React 19 rendering.",
      technicalTopics: ["TypeScript Generics", "Next.js RSC", "MongoDB Indexing"],
      systemDesignPrompts: ["Design an ATS-friendly job scoring pipeline"],
      behavioralQuestions: ["Describe a zero-cost infrastructure trade-off"],
    }));
  });

  afterEach(() => {
    resetMatchScorer();
    resetJobPageFetcher();
    resetBulletTailor();
    resetInterviewPrepGenerator();
  });

  afterAll(async () => {
    await stopMemoryMongo();
  });

  it("launches one-click recruiter demo session with seeded jobs and tracker cards", async () => {
    const agent = request.agent(app);
    const demoRes = await agent.post("/api/auth/demo");
    expect(demoRes.status).toBe(200);
    expect(demoRes.body.user.email).toBe("demo@aijobhunter.dev");

    const trackerRes = await agent.get("/api/tracker");
    expect(trackerRes.status).toBe(200);
    expect(trackerRes.body.applications.length).toBeGreaterThanOrEqual(3);
  });

  it("imports external job URL, rewrites ATS bullets, and auto-generates interview prep", async () => {
    const agent = request.agent(app);
    const reg = await agent.post("/api/auth/register").send({
      email: "portfolio@example.com",
      password: "Password123!",
      name: "Portfolio Dev",
    });
    agent.set("X-CSRF-Token", extractCsrfToken(reg));

    const importRes = await agent.post("/api/jobs/import-url").send({
      url: "https://boards.greenhouse.io/stripedemo/jobs/42",
    });
    expect(importRes.status).toBe(201);
    expect(importRes.body.job.title).toContain("Principal TypeScript Engineer");
    expect(importRes.body.job.remoteRegion).toBe("EMEA");
    expect(importRes.body.job.matchScore).toBe(90);

    const jobId = importRes.body.job.id as string;
    const appId = importRes.body.applicationId as string;

    const bulletsRes = await agent.post(`/api/match/${jobId}/tailor-bullets`);
    expect(bulletsRes.status).toBe(200);
    expect(bulletsRes.body.bullets).toHaveLength(2);

    const moveRes = await agent.patch(`/api/tracker/${appId}`).send({ status: "interview" });
    expect(moveRes.status).toBe(200);
    expect(moveRes.body.application.interviewPrep.technicalTopics).toContain("TypeScript Generics");
  });
});
