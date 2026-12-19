import request, { type Response } from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { AuditLog } from "../src/models/AuditLog.js";
import { RefreshToken } from "../src/models/RefreshToken.js";
import { extractCsrfToken } from "./setup/csrf.js";
import { clearMemoryMongo, startMemoryMongo, stopMemoryMongo } from "./setup/mongo.js";

function extractCookie(res: Response, name: string): string {
  const cookies = res.headers["set-cookie"];
  const list = Array.isArray(cookies) ? cookies : cookies ? [cookies] : [];
  for (const cookie of list) {
    const match = cookie.match(new RegExp(`(?:^|;\\s*)${name}=([^;]+)`));
    if (match) return decodeURIComponent(match[1]);
  }
  return "";
}

describe("30-Day Persistent Login: Rotating Refresh Tokens & Logout-All (Task 1.4)", () => {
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

  it("issues hashed refresh token, rotates on /refresh, and revokes entire family on reuse", async () => {
    const reg = await request(app).post("/api/auth/register").send({
      email: "persist@example.com",
      password: "Password123!",
      name: "Persist Dev",
    });
    expect(reg.status).toBe(201);

    const refresh1 = extractCookie(reg, "refresh_token");
    expect(refresh1.length).toBeGreaterThanOrEqual(64);

    // Raw refresh token must NEVER be stored in MongoDB
    const storedDocs = await RefreshToken.find({}).lean();
    expect(storedDocs).toHaveLength(1);
    expect(storedDocs[0].tokenHash).not.toBe(refresh1);

    // Rotate refresh1 -> refresh2
    const rot1 = await request(app)
      .post("/api/auth/refresh")
      .set("Cookie", [`refresh_token=${refresh1}`]);
    expect(rot1.status).toBe(200);
    expect(rot1.body.user.email).toBe("persist@example.com");

    const refresh2 = extractCookie(rot1, "refresh_token");
    expect(refresh2.length).toBeGreaterThanOrEqual(64);
    expect(refresh2).not.toBe(refresh1);

    // Replaying revoked refresh1 must trigger reuse detection and revoke the entire family
    const replay = await request(app)
      .post("/api/auth/refresh")
      .set("Cookie", [`refresh_token=${refresh1}`]);
    expect(replay.status).toBe(401);
    expect(replay.body.error).toMatch(/reuse detected/i);

    // Because the whole family was revoked, refresh2 must now also fail
    const afterReuse = await request(app)
      .post("/api/auth/refresh")
      .set("Cookie", [`refresh_token=${refresh2}`]);
    expect(afterReuse.status).toBe(401);

    const audit = await AuditLog.findOne({ action: "auth.refresh.reuse_detected" }).lean();
    expect(audit).not.toBeNull();
  });

  it("revokes current refresh token on /logout", async () => {
    const agent = request.agent(app);
    const reg = await agent.post("/api/auth/register").send({
      email: "logout@example.com",
      password: "Password123!",
      name: "Logout Dev",
    });
    const refresh1 = extractCookie(reg, "refresh_token");
    const csrf1 = extractCsrfToken(reg);

    const logoutRes = await agent.post("/api/auth/logout").set("X-CSRF-Token", csrf1);
    expect(logoutRes.status).toBe(200);

    const tryRefresh = await request(app)
      .post("/api/auth/refresh")
      .set("Cookie", [`refresh_token=${refresh1}`]);
    expect(tryRefresh.status).toBe(401);
  });

  it("invalidates all devices (access tokens + refresh tokens) on /logout-all", async () => {
    const deviceA = request.agent(app);
    const reg = await deviceA.post("/api/auth/register").send({
      email: "multidevice@example.com",
      password: "Password123!",
      name: "Multi Device",
    });
    const csrfA = extractCsrfToken(reg);

    const deviceB = request.agent(app);
    const loginB = await deviceB.post("/api/auth/login").send({
      email: "multidevice@example.com",
      password: "Password123!",
    });
    expect(loginB.status).toBe(200);
    const refreshB = extractCookie(loginB, "refresh_token");

    // Device B can access /me before logout-all
    expect((await deviceB.get("/api/auth/me")).status).toBe(200);

    // Device A triggers logout-all
    const logoutAllRes = await deviceA.post("/api/auth/logout-all").set("X-CSRF-Token", csrfA);
    expect(logoutAllRes.status).toBe(200);

    // Device B's existing access token is IMMEDIATELY rejected via tokenVersion check
    const meB = await deviceB.get("/api/auth/me");
    expect(meB.status).toBe(401);
    expect(meB.body.error).toMatch(/revoked/i);

    // Device B's refresh token is also revoked
    const refB = await request(app)
      .post("/api/auth/refresh")
      .set("Cookie", [`refresh_token=${refreshB}`]);
    expect(refB.status).toBe(401);

    const audit = await AuditLog.findOne({ action: "auth.logout_all" }).lean();
    expect(audit).not.toBeNull();
  });
});
