import request from "supertest";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { env } from "../src/config/env.js";
import { Job } from "../src/models/Job.js";
import { User } from "../src/models/User.js";
import { resetMatchScorer, setMatchScorer } from "../src/services/aiMatch.service.js";
import { extractCsrfToken } from "./setup/csrf.js";
import { clearMemoryMongo, startMemoryMongo, stopMemoryMongo } from "./setup/mongo.js";

describe("AI Quota Limits & BYOK Gemini API Key", () => {
  const app = createApp();
  const originalLimit = env.DAILY_AI_LIMIT;
  const originalMode = env.HOST_AI_MODE;

  beforeAll(async () => {
    await startMemoryMongo();
  });

  beforeEach(async () => {
    await clearMemoryMongo();
    env.HOST_AI_MODE = "limited";
    env.GEMINI_TEXT_MODEL = "mock-text";
    env.GEMINI_FAST_MODEL = "mock-fast";
    env.DAILY_AI_LIMIT = 2;
  });

  afterEach(() => {
    env.DAILY_AI_LIMIT = originalLimit;
    env.HOST_AI_MODE = originalMode;
    resetMatchScorer();
  });

  afterAll(async () => {
    await stopMemoryMongo();
  });

  it("blocks non-admin user with 429 after DAILY_AI_LIMIT, then unlocks unlimited with BYOK key", async () => {
    const seenKeys: Array<string | undefined> = [];
    setMatchScorer(async ({ apiKeyOverride }) => {
      seenKeys.push(apiKeyOverride);
      return {
        score: 85,
        matchedSkills: ["React"],
        missingSkills: [],
        summary: "Good match",
        tailoredPitch: "Pitch",
      };
    });

    const agent = request.agent(app);
    const reg = await agent.post("/api/auth/register").send({
      email: "byok@example.com",
      password: "Password123!",
      name: "Regular User",
    });
    agent.set("X-CSRF-Token", extractCsrfToken(reg));
    const userId = reg.body.user.id as string;

    const job = await Job.create({
      source: "remotive",
      externalId: "q-1",
      fingerprint: "fp-q-1",
      title: "Senior React Engineer",
      company: "QuotaCorp",
      location: "Remote",
      url: "https://example.com/q1",
    });

    expect((await agent.post(`/api/match/${String(job._id)}`)).status).toBe(200);
    expect((await agent.post(`/api/match/${String(job._id)}`)).status).toBe(200);

    // 3rd call exceeds DAILY_AI_LIMIT=2 on host key
    const blocked = await agent.post(`/api/match/${String(job._id)}`);
    expect(blocked.status).toBe(429);
    expect(blocked.body.error).toMatch(/Daily free AI limit reached/i);

    // Save personal BYOK Gemini API key
    const saveKey = await agent
      .patch("/api/profile")
      .send({ geminiApiKey: "user-personal-gemini-key-12345" });
    expect(saveKey.status).toBe(200);
    expect(saveKey.body.user.hasCustomApiKey).toBe(true);
    expect(saveKey.body.user.aiQuota.isUnlimited).toBe(true);
    expect(saveKey.body.user.encryptedGeminiApiKey).toBeUndefined();

    // Key is encrypted at rest in MongoDB
    const rawUser = await User.findById(userId);
    expect(rawUser?.encryptedGeminiApiKey).not.toContain("user-personal-gemini-key-12345");

    // 4th call now succeeds using user's own key!
    const unlocked = await agent.post(`/api/match/${String(job._id)}`);
    expect(unlocked.status).toBe(200);
    expect(seenKeys[2]).toBe("user-personal-gemini-key-12345");
  });

  it("allows admin users unlimited AI calls on the host key", async () => {
    setMatchScorer(async () => ({
      score: 90,
      matchedSkills: ["Node.js"],
      missingSkills: [],
      summary: "Admin match",
      tailoredPitch: "Pitch",
    }));

    const agent = request.agent(app);
    const reg = await agent.post("/api/auth/register").send({
      email: "admin@example.com",
      password: "Password123!",
      name: "Admin User",
    });
    agent.set("X-CSRF-Token", extractCsrfToken(reg));
    await User.updateOne({ _id: reg.body.user.id }, { role: "admin" });

    const job = await Job.create({
      source: "remotive",
      externalId: "q-2",
      fingerprint: "fp-q-2",
      title: "Staff Node Engineer",
      company: "AdminCorp",
      location: "Remote",
      url: "https://example.com/q2",
    });

    expect((await agent.post(`/api/match/${String(job._id)}`)).status).toBe(200);
    expect((await agent.post(`/api/match/${String(job._id)}`)).status).toBe(200);
    expect((await agent.post(`/api/match/${String(job._id)}`)).status).toBe(200);
  });

  it("blocks everyone on host key when HOST_AI_MODE=disabled and only allows admins in admin_only mode", async () => {
    setMatchScorer(async () => ({
      score: 88,
      matchedSkills: ["TypeScript"],
      missingSkills: [],
      summary: "Mode test",
      tailoredPitch: "Pitch",
    }));

    const agent = request.agent(app);
    const reg = await agent.post("/api/auth/register").send({
      email: "mode@example.com",
      password: "Password123!",
      name: "Mode Tester",
    });
    agent.set("X-CSRF-Token", extractCsrfToken(reg));

    const job = await Job.create({
      source: "remotive",
      externalId: "q-3",
      fingerprint: "fp-q-3",
      title: "Senior TS Engineer",
      company: "ModeCorp",
      location: "Remote",
      url: "https://example.com/q3",
    });

    env.HOST_AI_MODE = "disabled";
    const disabledRes = await agent.post(`/api/match/${String(job._id)}`);
    expect(disabledRes.status).toBe(503);

    env.HOST_AI_MODE = "admin_only";
    const nonAdminRes = await agent.post(`/api/match/${String(job._id)}`);
    expect(nonAdminRes.status).toBe(403);

    await User.updateOne({ _id: reg.body.user.id }, { role: "admin" });
    const adminRes = await agent.post(`/api/match/${String(job._id)}`);
    expect(adminRes.status).toBe(200);
  });
});
