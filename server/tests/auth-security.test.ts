import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { AuditLog } from "../src/models/AuditLog.js";
import { User } from "../src/models/User.js";
import { extractCsrfToken } from "./setup/csrf.js";
import { clearMemoryMongo, startMemoryMongo, stopMemoryMongo } from "./setup/mongo.js";

describe("CSRF Protection, Password Hashing, Login Lockout & Audit Logs (Task 1.3)", () => {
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

  it("enforces double-submit CSRF token on cookie-authenticated mutations", async () => {
    const agent = request.agent(app);
    const reg = await agent.post("/api/auth/register").send({
      email: "csrf@example.com",
      password: "Password123!",
      name: "CSRF Tester",
    });
    expect(reg.status).toBe(201);
    const csrfToken = extractCsrfToken(reg);
    expect(csrfToken.length).toBeGreaterThanOrEqual(32);

    // Missing X-CSRF-Token header must be rejected with 403
    const missingCsrf = await agent.patch("/api/profile").send({ headline: "Blocked" });
    expect(missingCsrf.status).toBe(403);
    expect(missingCsrf.body.error).toMatch(/CSRF/i);

    // Wrong X-CSRF-Token header must be rejected with 403
    const wrongCsrf = await agent
      .patch("/api/profile")
      .set("X-CSRF-Token", "wrong-token-value-1234567890")
      .send({ headline: "Blocked" });
    expect(wrongCsrf.status).toBe(403);

    // Valid X-CSRF-Token succeeds
    const validCsrf = await agent
      .patch("/api/profile")
      .set("X-CSRF-Token", csrfToken)
      .send({ headline: "Verified Engineer" });
    expect(validCsrf.status).toBe(200);
    expect(validCsrf.body.user.headline).toBe("Verified Engineer");

    // GET /api/auth/csrf issues a fresh token
    const fresh = await agent.get("/api/auth/csrf");
    expect(fresh.status).toBe(200);
    expect(typeof fresh.body.csrfToken).toBe("string");
    expect(fresh.body.csrfToken.length).toBeGreaterThanOrEqual(32);
  });

  it("locks account after 5 consecutive failed logins and records audit log events", async () => {
    const reg = await request(app).post("/api/auth/register").send({
      email: "lockout@example.com",
      password: "CorrectPassword123!",
      name: "Lockout Tester",
    });
    expect(reg.status).toBe(201);

    // Verify bcrypt hash is stored cleanly
    const dbUser = await User.findOne({ email: "lockout@example.com" });
    expect(dbUser?.passwordHash).toMatch(/^\$2[aby]\$/);

    // 4 failed attempts return 401
    for (let i = 0; i < 4; i++) {
      const fail = await request(app).post("/api/auth/login").send({
        email: "lockout@example.com",
        password: "WrongPassword!",
      });
      expect(fail.status).toBe(401);
    }

    // 5th failed attempt triggers 423 Locked
    const fifthFail = await request(app).post("/api/auth/login").send({
      email: "lockout@example.com",
      password: "WrongPassword!",
    });
    expect(fifthFail.status).toBe(423);
    expect(fifthFail.body.error).toMatch(/locked/i);

    // Even the correct password is blocked while locked
    const blockedGoodPass = await request(app).post("/api/auth/login").send({
      email: "lockout@example.com",
      password: "CorrectPassword123!",
    });
    expect(blockedGoodPass.status).toBe(423);

    // Verify AuditLog captured register, failed, and locked events without storing passwords
    const logs = await AuditLog.find({}).lean();
    const actions = logs.map((l) => l.action);
    expect(actions).toContain("auth.register");
    expect(actions).toContain("auth.login.failed");
    expect(actions).toContain("auth.login.locked");
    expect(JSON.stringify(logs)).not.toContain("CorrectPassword123!");
    expect(JSON.stringify(logs)).not.toContain("WrongPassword!");
  });

  it("rejects oversized passwords (>128 chars) to prevent bcrypt DoS", async () => {
    const res = await request(app).post("/api/auth/register").send({
      email: "dos@example.com",
      password: "A".repeat(200),
      name: "DoS Tester",
    });
    expect(res.status).toBe(400);
    expect(res.body.error).toBe("Validation failed");
  });
});
