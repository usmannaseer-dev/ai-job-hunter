import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { Application } from "../src/models/Application.js";
import { AuditLog } from "../src/models/AuditLog.js";
import { ChatMessage } from "../src/models/ChatMessage.js";
import { Job } from "../src/models/Job.js";
import { MatchScore } from "../src/models/MatchScore.js";
import { RefreshToken } from "../src/models/RefreshToken.js";
import { User } from "../src/models/User.js";
import { extractCsrfToken } from "./setup/csrf.js";
import { clearMemoryMongo, startMemoryMongo, stopMemoryMongo } from "./setup/mongo.js";

describe("Delete Account with Password Confirm & Cascade Deletion (Task 1.6)", () => {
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

  it("blocks deletion on wrong password or demo account, and cascades all user data on valid confirmation", async () => {
    // 1. Demo account cannot be deleted
    const demoAgent = request.agent(app);
    const demoRes = await demoAgent.post("/api/auth/demo");
    demoAgent.set("X-CSRF-Token", extractCsrfToken(demoRes));
    const demoDelete = await demoAgent
      .delete("/api/auth/account")
      .send({ password: "DemoPassword123!", confirmation: "DELETE" });
    expect(demoDelete.status).toBe(403);

    // 2. Register Alice (to be deleted) and Bob (must remain untouched)
    const alice = request.agent(app);
    const regA = await alice.post("/api/auth/register").send({
      email: "delete-alice@example.com",
      password: "AlicePassword123!",
      name: "Alice Delete",
    });
    alice.set("X-CSRF-Token", extractCsrfToken(regA));
    const aliceId = regA.body.user.id as string;

    const bob = request.agent(app);
    const regB = await bob.post("/api/auth/register").send({
      email: "keep-bob@example.com",
      password: "BobPassword123!",
      name: "Bob Keep",
    });
    bob.set("X-CSRF-Token", extractCsrfToken(regB));
    const bobId = regB.body.user.id as string;

    const job = await Job.create({
      source: "remotive",
      externalId: "del-job-1",
      fingerprint: "fp-del-1",
      title: "Senior TypeScript Engineer",
      company: "CascadeCorp",
      location: "Remote",
      url: "https://example.com/del-1",
    });

    await Application.create([
      { userId: aliceId, jobId: job._id, status: "saved", notes: "Alice" },
      { userId: bobId, jobId: job._id, status: "saved", notes: "Bob" },
    ]);
    await MatchScore.create([
      {
        userId: aliceId,
        jobId: job._id,
        score: 88,
        matchedSkills: ["TS"],
        missingSkills: [],
        summary: "Alice",
        tailoredPitch: "A",
        modelUsed: "mock",
      },
      {
        userId: bobId,
        jobId: job._id,
        score: 92,
        matchedSkills: ["TS"],
        missingSkills: [],
        summary: "Bob",
        tailoredPitch: "B",
        modelUsed: "mock",
      },
    ]);
    await ChatMessage.create([
      { userId: aliceId, role: "user", content: "Alice msg" },
      { userId: bobId, role: "user", content: "Bob msg" },
    ]);

    // Wrong password must return 401 and preserve Alice's records
    const wrongPass = await alice
      .delete("/api/auth/account")
      .send({ password: "WrongPassword!", confirmation: "DELETE" });
    expect(wrongPass.status).toBe(401);
    expect(await User.findById(aliceId)).not.toBeNull();

    // Missing DELETE confirmation must return 400
    const badConfirm = await alice
      .delete("/api/auth/account")
      .send({ password: "AlicePassword123!", confirmation: "yes" });
    expect(badConfirm.status).toBe(400);

    // Valid password + DELETE cascades all Alice data
    const okDelete = await alice
      .delete("/api/auth/account")
      .send({ password: "AlicePassword123!", confirmation: "DELETE" });
    expect(okDelete.status).toBe(200);
    expect(okDelete.body.ok).toBe(true);

    expect(await User.findById(aliceId)).toBeNull();
    expect(await Application.countDocuments({ userId: aliceId })).toBe(0);
    expect(await MatchScore.countDocuments({ userId: aliceId })).toBe(0);
    expect(await ChatMessage.countDocuments({ userId: aliceId })).toBe(0);
    expect(await RefreshToken.countDocuments({ userId: aliceId })).toBe(0);

    // Bob's records remain completely untouched
    expect(await User.findById(bobId)).not.toBeNull();
    expect(await Application.countDocuments({ userId: bobId })).toBe(1);
    expect(await MatchScore.countDocuments({ userId: bobId })).toBe(1);
    expect(await ChatMessage.countDocuments({ userId: bobId })).toBe(1);

    // Alice's session cookie is cleared
    expect((await alice.get("/api/auth/me")).status).toBe(401);

    // Audit log captured deletion
    const audit = await AuditLog.findOne({ action: "auth.account.deleted" }).lean();
    expect(audit).not.toBeNull();
  });
});
