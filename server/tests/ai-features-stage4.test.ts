import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { env } from "../src/config/env.js";
import { Job } from "../src/models/Job.js";
import { extractCsrfToken } from "./setup/csrf.js";
import { clearMemoryMongo, startMemoryMongo, stopMemoryMongo } from "./setup/mongo.js";

describe("Stage 4 AI Features — Grounded Resume Diff (Task 4.1)", () => {
  const app = createApp();
  const originalHostMode = env.HOST_AI_MODE;

  beforeAll(async () => {
    await startMemoryMongo();
  });

  beforeEach(async () => {
    await clearMemoryMongo();
    env.HOST_AI_MODE = "disabled"; // Must work with zero AI keys!
  });

  afterAll(async () => {
    env.HOST_AI_MODE = originalHostMode;
    await stopMemoryMongo();
  });

  it("generates grounded resume diff with CV citations and missing skills list at zero API cost", async () => {
    const agent = request.agent(app);
    const reg = await agent.post("/api/auth/register").send({
      email: "diff@example.com",
      password: "Password123!",
      name: "Diff Tester",
    });
    agent.set("X-CSRF-Token", extractCsrfToken(reg));

    await agent
      .post("/api/profile/resume")
      .attach(
        "resume",
        Buffer.from(
          "EXPERIENCE\n- Built Next.js 15 and React 19 web applications with strict TypeScript.\n- Designed Express 5 MVC APIs on MongoDB Atlas M0 with 30-day TTL indexes."
        ),
        { filename: "cv.txt", contentType: "text/plain" }
      );

    const job = await Job.create({
      source: "remotive",
      externalId: "diff-job-1",
      fingerprint: "fp-diff-1",
      title: "Senior Full Stack Engineer",
      company: "CloudLabs",
      location: "Worldwide",
      tags: ["React", "Next.js", "TypeScript", "Kubernetes"],
      description: "Build React and Next.js apps with TypeScript and deploy on Kubernetes.",
      url: "https://example.com/diff-1",
    });

    const res = await agent.post(`/api/ai-tools/resume-diff/${String(job._id)}`);
    expect(res.status).toBe(200);
    expect(res.body.providerId).toBe("local-rule");
    expect(res.body.diffs.length).toBeGreaterThanOrEqual(3);
    expect(res.body.diffs[0].original.length).toBeGreaterThan(10);
    expect(res.body.diffs[0].tailored.length).toBeGreaterThan(10);
    expect(res.body.diffs[0].citationChunkId).toBeTruthy();
    expect(res.body.missingFromCv).toContain("Kubernetes");
  });

  it("runs ATS gap, cover letter/follow-up, JD red-flag analyzer, mock interview, skill roadmap, and application analytics at zero API cost", async () => {
    const agent = request.agent(app);
    const reg = await agent.post("/api/auth/register").send({
      email: "studio@example.com",
      password: "Password123!",
      name: "Studio Dev",
    });
    agent.set("X-CSRF-Token", extractCsrfToken(reg));

    // 4.2 ATS Gap
    const ats = await agent.post("/api/ai-tools/ats-gap").send({
      jobTitle: "Senior Full Stack Engineer",
      jobDescription:
        "We need React, Next.js, TypeScript, Node.js, Kubernetes, and Rust experience.",
    });
    expect(ats.status).toBe(200);
    expect(ats.body.matchedKeywords).toEqual(expect.arrayContaining(["React", "TypeScript"]));
    expect(ats.body.missingKeywords).toEqual(expect.arrayContaining(["Kubernetes", "Rust"]));

    // 4.3 Cover letter & follow-up
    const cl = await agent.post("/api/ai-tools/cover-letter").send({
      jobTitle: "Senior Full Stack Engineer",
      company: "AcmeCloud",
      jobDescription: "React, Next.js, Node.js, TypeScript remote engineering team.",
      kind: "cover_letter",
    });
    expect(cl.status).toBe(200);
    expect(cl.body.content).toContain("AcmeCloud");

    // 4.4 JD Red-flag analyzer
    const jd = await agent.post("/api/ai-tools/jd-analyze").send({
      jobTitle: "Senior Backend Engineer",
      company: "HustleCo",
      description:
        "Looking for a rockstar ninja who loves unpaid trial assignments and 24/7 on-call. Node.js and Docker.",
    });
    expect(jd.status).toBe(200);
    expect(jd.body.seniority).toBe("Senior");
    expect(jd.body.redFlags.length).toBeGreaterThanOrEqual(2);

    // 4.5 Mock interview feedback
    const mock = await agent.post("/api/ai-tools/mock-interview").send({
      question: "Describe a production scaling challenge.",
      answer:
        "In our Situation we had slow MongoDB queries. My Task was reducing p95 latency. I architected compound indexes and caching trade-offs, reducing latency by 65% across 100k users.",
      roleTitle: "Senior Backend Engineer",
    });
    expect(mock.status).toBe(200);
    expect(mock.body.score).toBeGreaterThanOrEqual(75);
    expect(mock.body.strengths.length).toBeGreaterThan(0);

    // 4.6 Skill-gap learning roadmap
    const roadmap = await agent.post("/api/ai-tools/skill-roadmap").send({
      targetSkills: ["React", "Kubernetes", "Go"],
      weeklyHours: 8,
    });
    expect(roadmap.status).toBe(200);
    expect(roadmap.body.missingSkills).toEqual(["Kubernetes", "Go"]);
    expect(roadmap.body.phases).toHaveLength(2);

    // 4.7 Application analytics
    const analytics = await agent.get("/api/ai-tools/analytics");
    expect(analytics.status).toBe(200);
    expect(analytics.body.totalTracked).toBe(0);
    expect(analytics.body.funnel).toHaveLength(6);

    // 4.8 Streaming career coach works with ZERO AI keys via AiRouter
    const streamRes = await agent.post("/api/chat/stream").send({
      content: "How do I pitch my React experience?",
    });
    expect(streamRes.status).toBe(200);
    expect(streamRes.headers["content-type"]).toContain("text/event-stream");
    expect(streamRes.text).toContain("Local Zero-Key Mode");
  });
});
