import request from "supertest";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { env } from "../src/config/env.js";
import { Job } from "../src/models/Job.js";
import { resetMatchScorer, setMatchScorer } from "../src/services/aiMatch.service.js";
import { resetCareerChatStream, setCareerChatStream } from "../src/services/chat.service.js";
import { extractCsrfToken } from "./setup/csrf.js";
import { clearMemoryMongo, startMemoryMongo, stopMemoryMongo } from "./setup/mongo.js";

describe("AI Match Scoring, Application Tracker & Career Chat SSE", () => {
  const app = createApp();

  beforeAll(async () => {
    await startMemoryMongo();
  });

  beforeEach(async () => {
    await clearMemoryMongo();
    env.HOST_AI_MODE = "limited";
    env.GEMINI_TEXT_MODEL = "mock-gemini-text";
    env.GEMINI_FAST_MODEL = "mock-gemini-fast";

    setMatchScorer(async () => ({
      score: 91,
      matchedSkills: ["React", "Next.js", "TypeScript", "Node.js"],
      missingSkills: ["Kubernetes"],
      summary: "Strong fit for Senior Full Stack role.",
      tailoredPitch: "Highlight your Next.js 15 + Node.js microservices architecture.",
    }));

    setCareerChatStream(async function* () {
      yield "Focus on ";
      yield "system design impact.";
    });
  });

  afterEach(() => {
    resetMatchScorer();
    resetCareerChatStream();
  });

  afterAll(async () => {
    await stopMemoryMongo();
  });

  it("scores a job, tracks application stages, and streams career chat SSE", async () => {
    const agent = request.agent(app);
    const reg = await agent.post("/api/auth/register").send({
      email: "senior@example.com",
      password: "Password123!",
      name: "Senior Engineer",
    });
    agent.set("X-CSRF-Token", extractCsrfToken(reg));

    const job = await Job.create({
      source: "remotive",
      externalId: "job-99",
      fingerprint: "fp-99",
      title: "Staff React & Node Engineer",
      company: "CloudScale",
      location: "Remote",
      isRemote: true,
      tags: ["React", "Next.js", "TypeScript", "Node.js", "Kubernetes"],
      description: "Lead frontend and backend architecture.",
      url: "https://example.com/job-99",
      postedAt: new Date(),
    });

    const matchRes = await agent.post(`/api/match/${String(job._id)}`);
    expect(matchRes.status).toBe(200);
    expect(matchRes.body.match.score).toBe(91);
    expect(matchRes.body.match.matchedSkills).toContain("Next.js");

    const createAppRes = await agent.post("/api/tracker").send({
      jobId: String(job._id),
      status: "saved",
      notes: "Great compensation band",
    });
    expect(createAppRes.status).toBe(201);
    const appId = createAppRes.body.application.id as string;

    const patchAppRes = await agent
      .patch(`/api/tracker/${appId}`)
      .send({ status: "interview", notes: "Technical screen scheduled" });
    expect(patchAppRes.status).toBe(200);
    expect(patchAppRes.body.application.status).toBe("interview");

    const chatRes = await agent.post("/api/chat/stream").send({
      content: "How should I pitch my Next.js experience?",
      jobId: String(job._id),
    });
    expect(chatRes.status).toBe(200);
    expect(chatRes.headers["content-type"]).toContain("text/event-stream");
    expect(chatRes.text).toContain("Focus on ");
    expect(chatRes.text).toContain("system design impact.");
    expect(chatRes.text).toContain("event: done");

    const historyRes = await agent.get("/api/chat/messages");
    expect(historyRes.body.messages).toHaveLength(2);
  });
});
