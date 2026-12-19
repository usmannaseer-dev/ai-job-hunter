import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { AuditLog } from "../src/models/AuditLog.js";
import { ChatMessage } from "../src/models/ChatMessage.js";
import { Job } from "../src/models/Job.js";
import { MatchScore } from "../src/models/MatchScore.js";
import { User } from "../src/models/User.js";
import { seedAdminFromEnv } from "../src/services/adminSeed.service.js";
import { extractCsrfToken } from "./setup/csrf.js";
import { clearMemoryMongo, startMemoryMongo, stopMemoryMongo } from "./setup/mongo.js";

describe("RBAC, Env Admin Seeding & Cross-User IDOR Protection (Task 1.5)", () => {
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

  it("seeds admin from env vars idempotently and enforces admin-only /api/admin routes", async () => {
    const first = await seedAdminFromEnv({
      email: "root-admin@example.com",
      password: "AdminPassword123!",
    });
    expect(first).toEqual({ seeded: true, action: "created" });

    const second = await seedAdminFromEnv({
      email: "root-admin@example.com",
      password: "AdminPassword123!",
    });
    expect(second).toEqual({ seeded: true, action: "unchanged" });

    // Regular user cannot self-assign admin role on register or profile update
    const regularAgent = request.agent(app);
    const regUser = await regularAgent.post("/api/auth/register").send({
      email: "regular@example.com",
      password: "Password123!",
      name: "Regular User",
      role: "admin",
    });
    expect(regUser.status).toBe(201);
    expect(regUser.body.user.role).toBe("user");
    const regularId = regUser.body.user.id as string;
    regularAgent.set("X-CSRF-Token", extractCsrfToken(regUser));

    const blockedOverview = await regularAgent.get("/api/admin/overview");
    expect(blockedOverview.status).toBe(403);
    const blockedRole = await regularAgent
      .patch(`/api/admin/users/${regularId}/role`)
      .send({ role: "admin" });
    expect(blockedRole.status).toBe(403);

    // Admin can sign in, view overview, list users, and promote regular user
    const adminAgent = request.agent(app);
    const adminLogin = await adminAgent.post("/api/auth/login").send({
      email: "root-admin@example.com",
      password: "AdminPassword123!",
    });
    expect(adminLogin.status).toBe(200);
    expect(adminLogin.body.user.role).toBe("admin");
    const adminId = adminLogin.body.user.id as string;
    adminAgent.set("X-CSRF-Token", extractCsrfToken(adminLogin));

    const overview = await adminAgent.get("/api/admin/overview");
    expect(overview.status).toBe(200);
    expect(overview.body.stats.totalUsers).toBe(2);
    expect(overview.body.stats.adminUsers).toBe(1);

    const usersRes = await adminAgent.get("/api/admin/users");
    expect(usersRes.status).toBe(200);
    expect(usersRes.body.users).toHaveLength(2);
    expect(usersRes.body.users[0].passwordHash).toBeUndefined();

    // Admin cannot demote themselves
    const selfDemote = await adminAgent
      .patch(`/api/admin/users/${adminId}/role`)
      .send({ role: "user" });
    expect(selfDemote.status).toBe(400);

    // Admin can promote regular user
    const promote = await adminAgent
      .patch(`/api/admin/users/${regularId}/role`)
      .send({ role: "admin" });
    expect(promote.status).toBe(200);
    expect(promote.body.user.role).toBe("admin");

    const rbacLogs = await AuditLog.find({ action: "security.rbac.denied" }).lean();
    expect(rbacLogs.length).toBeGreaterThanOrEqual(1);
    const roleLogs = await AuditLog.find({ action: "admin.role.updated" }).lean();
    expect(roleLogs).toHaveLength(1);
  });

  it("prevents cross-user IDOR across applications, match scores, and chat messages", async () => {
    const userA = request.agent(app);
    const regA = await userA.post("/api/auth/register").send({
      email: "alice@example.com",
      password: "Password123!",
      name: "Alice",
    });
    userA.set("X-CSRF-Token", extractCsrfToken(regA));
    const aliceId = regA.body.user.id as string;

    const userB = request.agent(app);
    const regB = await userB.post("/api/auth/register").send({
      email: "bob@example.com",
      password: "Password123!",
      name: "Bob",
    });
    userB.set("X-CSRF-Token", extractCsrfToken(regB));

    const job = await Job.create({
      source: "remotive",
      externalId: "idor-job-1",
      fingerprint: "fp-idor-1",
      title: "Senior Node Engineer",
      company: "Acme",
      location: "Remote",
      url: "https://example.com/idor-1",
    });

    // Alice creates an application, a match score, and a chat message
    const appRes = await userA.post("/api/tracker").send({
      jobId: String(job._id),
      status: "saved",
      notes: "Alice private notes",
    });
    expect(appRes.status).toBe(201);
    const aliceAppId = appRes.body.application.id as string;

    await MatchScore.create({
      userId: aliceId,
      jobId: job._id,
      score: 95,
      matchedSkills: ["Node.js"],
      missingSkills: [],
      summary: "Alice private match",
      tailoredPitch: "Alice pitch",
      modelUsed: "mock",
    });

    await ChatMessage.create({
      userId: aliceId,
      role: "user",
      content: "Alice private career question",
    });

    // Bob tries to modify or delete Alice's application -> must get 404
    const bobPatch = await userB
      .patch(`/api/tracker/${aliceAppId}`)
      .send({ notes: "Hacked by Bob" });
    expect(bobPatch.status).toBe(404);

    const bobDelete = await userB.delete(`/api/tracker/${aliceAppId}`);
    expect(bobDelete.status).toBe(404);

    // Bob's lists must not contain any of Alice's data
    const bobApps = await userB.get("/api/tracker");
    expect(bobApps.body.applications).toHaveLength(0);

    const bobMatches = await userB.get("/api/match");
    expect(bobMatches.body.matches).toHaveLength(0);

    const bobChat = await userB.get("/api/chat/messages");
    expect(bobChat.body.messages).toHaveLength(0);

    // Bob clearing chat must not delete Alice's messages
    await userB.delete("/api/chat/messages");
    const aliceChat = await userA.get("/api/chat/messages");
    expect(aliceChat.body.messages).toHaveLength(1);

    // Verify Alice's role wasn't tampered with
    const aliceDb = await User.findById(aliceId);
    expect(aliceDb?.role).toBe("user");
  });
});
