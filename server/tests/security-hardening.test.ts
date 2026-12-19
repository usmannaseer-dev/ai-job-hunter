import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { env } from "../src/config/env.js";
import { sanitizeNoSqlPayload } from "../src/middlewares/security.js";
import { extractCsrfToken } from "./setup/csrf.js";
import { clearMemoryMongo, startMemoryMongo, stopMemoryMongo } from "./setup/mongo.js";

describe("Express Security Hardening (Task 1.2)", () => {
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

  it("sets strict Helmet CSP headers and hides X-Powered-By", async () => {
    const res = await request(app).get("/api/health");
    expect(res.status).toBe(200);
    expect(res.headers["x-powered-by"]).toBeUndefined();
    expect(res.headers["content-security-policy"]).toContain("default-src 'none'");
    expect(res.headers["content-security-policy"]).toContain("frame-ancestors 'none'");
    expect(res.headers["referrer-policy"]).toBe("no-referrer");
  });

  it("enforces strict CORS allowlist", async () => {
    const blocked = await request(app).get("/api/health").set("Origin", "https://evil.example.com");
    expect(blocked.status).toBe(403);
    expect(blocked.body.error).toMatch(/CORS/i);

    const allowed = await request(app).get("/api/health").set("Origin", env.CLIENT_URL);
    expect(allowed.status).toBe(200);
    expect(allowed.headers["access-control-allow-origin"]).toBe(env.CLIENT_URL);
  });

  it("strips MongoDB operator keys and prototype-pollution keys", () => {
    const dirty = {
      email: "a@b.com",
      $gt: "",
      nested: { "$ne": "admin", "safe.key": "drop", ok: "yes" },
      constructor: { prototype: { polluted: true } },
    };
    const cleaned = sanitizeNoSqlPayload(dirty) as Record<string, unknown>;
    expect(cleaned.$gt).toBeUndefined();
    expect(cleaned.email).toBe("a@b.com");
    expect(cleaned.nested).toEqual({ ok: "yes" });
    expect(Object.prototype.hasOwnProperty.call(cleaned, "constructor")).toBe(false);
  });

  it("returns 400 for malformed JSON, invalid ObjectIds, and handles HPP + regex metacharacters safely", async () => {
    const badJson = await request(app)
      .post("/api/auth/login")
      .set("Content-Type", "application/json")
      .send('{"email": "broken"');
    expect(badJson.status).toBe(400);
    expect(badJson.body.error).toMatch(/Malformed JSON/i);

    const agent = request.agent(app);
    await agent.post("/api/auth/register").send({
      email: "hardening@example.com",
      password: "Password123!",
      name: "Hardening Tester",
    });

    const invalidId = await agent.get("/api/jobs/not-a-valid-object-id");
    expect(invalidId.status).toBe(400);
    expect(invalidId.body.error).toBe("Validation failed");

    // Duplicate query params (HPP) + regex metacharacters must not crash
    const hppAndRegex = await agent.get("/api/jobs?q=foo&q=(a+)+$");
    expect(hppAndRegex.status).toBe(200);
    expect(Array.isArray(hppAndRegex.body.jobs)).toBe(true);
  });

  it("blocks SSRF private/loopback/metadata URLs on /api/jobs/import-url", async () => {
    const agent = request.agent(app);
    const reg = await agent.post("/api/auth/register").send({
      email: "ssrf@example.com",
      password: "Password123!",
      name: "SSRF Tester",
    });
    agent.set("X-CSRF-Token", extractCsrfToken(reg));

    for (const url of [
      "http://169.254.169.254/latest/meta-data/",
      "https://127.0.0.1/admin",
      "https://localhost/internal",
      "https://10.0.0.1/jobs",
    ]) {
      const res = await agent.post("/api/jobs/import-url").send({ url });
      expect(res.status).toBe(400);
    }
  });

  it("rejects invalid x-scan-secret and disallowed resume file types", async () => {
    const scanRes = await request(app)
      .post("/api/scan/run")
      .set("x-scan-secret", "wrong-secret");
    expect(scanRes.status).toBe(401);

    const agent = request.agent(app);
    const reg = await agent.post("/api/auth/register").send({
      email: "upload@example.com",
      password: "Password123!",
      name: "Upload Tester",
    });
    agent.set("X-CSRF-Token", extractCsrfToken(reg));

    const badUpload = await agent
      .post("/api/profile/resume")
      .attach("resume", Buffer.from("MZ-binary"), {
        filename: "malware.exe",
        contentType: "application/octet-stream",
      });
    expect(badUpload.status).toBe(400);
    expect(badUpload.body.error).toMatch(/Only PDF, DOCX, or plain text/i);
  });
});
