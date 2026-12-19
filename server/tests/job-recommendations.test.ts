import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { env } from "../src/config/env.js";
import { Job } from "../src/models/Job.js";
import { extractCsrfToken } from "./setup/csrf.js";
import { clearMemoryMongo, startMemoryMongo, stopMemoryMongo } from "./setup/mongo.js";

describe("Zero-Key Profile Match Scoring & Job Recommendations (Task 3.5)", () => {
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

  it("ranks jobs by profile skills, target role, remote fit, and salary with zero AI keys", async () => {
    const agent = request.agent(app);
    const reg = await agent.post("/api/auth/register").send({
      email: "reco@example.com",
      password: "Password123!",
      name: "Senior React Dev",
    });
    agent.set("X-CSRF-Token", extractCsrfToken(reg));

    await agent.patch("/api/profile").send({
      headline: "Senior Full Stack Engineer",
      skills: ["React", "Next.js", "Node.js", "TypeScript", "MongoDB"],
      minSalaryUsd: 130000,
      remoteOnly: true,
    });

    await Job.create([
      {
        source: "remotive",
        externalId: "r-low",
        fingerprint: "fp-r-low",
        title: "Junior PHP Intern",
        company: "LegacyCo",
        location: "Onsite",
        isRemote: false,
        salaryMin: 40000,
        salaryMax: 55000,
        tags: ["PHP", "Laravel"],
        description: "Onsite legacy PHP maintenance.",
        url: "https://example.com/r-low",
      },
      {
        source: "jobicy",
        externalId: "r-high",
        fingerprint: "fp-r-high",
        title: "Senior Full Stack Engineer (React / Node.js)",
        company: "CloudScale",
        location: "Worldwide",
        isRemote: true,
        salaryMin: 145000,
        salaryMax: 175000,
        tags: ["React", "Next.js", "Node.js", "TypeScript"],
        description: "Build distributed Next.js and Node.js applications with MongoDB.",
        url: "https://example.com/r-high",
      },
    ]);

    const res = await agent.get("/api/jobs/recommendations?limit=5");
    expect(res.status).toBe(200);
    expect(res.body.recommendations).toHaveLength(2);
    expect(res.body.recommendations[0].title).toContain("Senior Full Stack Engineer");
    expect(res.body.recommendations[0].recommendationScore).toBeGreaterThan(
      res.body.recommendations[1].recommendationScore
    );
    expect(res.body.recommendations[0].matchedSkills).toEqual(
      expect.arrayContaining(["React", "Next.js", "Node.js", "TypeScript"])
    );
    expect(res.body.recommendations[0].reasons.length).toBeGreaterThan(0);
  });
});
