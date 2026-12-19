import request from "supertest";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { resetPdfExtractor, setPdfExtractor } from "../src/services/resume.service.js";
import { extractCsrfToken } from "./setup/csrf.js";
import { clearMemoryMongo, startMemoryMongo, stopMemoryMongo } from "./setup/mongo.js";

describe("Auth & Profile + Resume Parsing", () => {
  const app = createApp();

  beforeAll(async () => {
    await startMemoryMongo();
  });

  beforeEach(async () => {
    await clearMemoryMongo();
    setPdfExtractor(async () => "Senior Software Engineer with React, Next.js, Node.js, TypeScript, and AWS.");
  });

  afterEach(() => {
    resetPdfExtractor();
  });

  afterAll(async () => {
    await stopMemoryMongo();
  });

  it("registers, logs in, updates career profile, and parses uploaded PDF resume", async () => {
    const agent = request.agent(app);
    const reg = await agent.post("/api/auth/register").send({
      email: "dev@example.com",
      password: "Password123!",
      name: "Senior Dev",
    });
    expect(reg.status).toBe(201);
    expect(reg.body.user.passwordHash).toBeUndefined();
    agent.set("X-CSRF-Token", extractCsrfToken(reg));

    const patch = await agent.patch("/api/profile").send({
      headline: "Staff Full Stack Engineer",
      minSalaryUsd: 140000,
      alertEmailEnabled: true,
      alertMinScore: 80,
    });
    expect(patch.status).toBe(200);
    expect(patch.body.user.headline).toBe("Staff Full Stack Engineer");

    const upload = await agent
      .post("/api/profile/resume")
      .attach("resume", Buffer.from("%PDF-1.4 fake"), {
        filename: "resume.pdf",
        contentType: "application/pdf",
      });
    expect(upload.status).toBe(200);
    expect(upload.body.extractedSkills).toContain("Next.js");
    expect(upload.body.extractedSkills).toContain("AWS");
    expect(upload.body.user.resumeFileName).toBe("resume.pdf");
  });
});
