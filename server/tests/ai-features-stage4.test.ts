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
});
