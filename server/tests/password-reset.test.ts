import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../src/app.js";
import { PasswordReset } from "../src/models/PasswordReset.js";
import { RefreshToken } from "../src/models/RefreshToken.js";
import { hashResetCode } from "../src/services/auth.service.js";
import * as emailService from "../src/services/email.service.js";
import { clearMemoryMongo, startMemoryMongo, stopMemoryMongo } from "./setup/mongo.js";

const app = createApp();

describe("Password Hardening & Forgot-Password 6-Digit Code Flow", () => {
  beforeAll(async () => {
    await startMemoryMongo();
  });

  beforeEach(async () => {
    await clearMemoryMongo();
    vi.restoreAllMocks();
  });

  afterAll(async () => {
    await stopMemoryMongo();
  });

  it("rejects weak passwords on registration and accepts hardened passwords", async () => {
    const weakRes = await request(app).post("/api/auth/register").send({
      name: "Usman Test",
      email: "weak@example.com",
      password: "simplepassword",
    });
    expect(weakRes.status).toBe(400);

    const strongRes = await request(app).post("/api/auth/register").send({
      name: "Usman Test",
      email: "strong@example.com",
      password: "Strong#Password2026!",
    });
    expect(strongRes.status).toBe(201);
  });

  it("sends a 6-digit code, blocks wrong codes, resets password, and revokes old sessions", async () => {
    let capturedCode = "";
    vi.spyOn(emailService, "sendPasswordResetCodeEmail").mockImplementation(async (_email, code) => {
      capturedCode = code;
      return { sent: true, provider: "brevo" };
    });

    const reg = await request(app).post("/api/auth/register").send({
      name: "Usman Reset",
      email: "reset-user@example.com",
      password: "Initial#Password2026!",
    });
    expect(reg.status).toBe(201);

    // Unknown email still returns generic 200 (no enumeration)
    const unknownRes = await request(app)
      .post("/api/auth/forgot-password")
      .send({ email: "nobody@example.com" });
    expect(unknownRes.status).toBe(200);
    expect(capturedCode).toBe("");

    // Registered email triggers 6-digit code
    const forgotRes = await request(app)
      .post("/api/auth/forgot-password")
      .send({ email: "reset-user@example.com" });
    expect(forgotRes.status).toBe(200);
    expect(capturedCode).toMatch(/^\d{6}$/);

    // Stored hash matches SHA-256 of code (never plaintext)
    const stored = await PasswordReset.findOne({ email: "reset-user@example.com" });
    expect(stored).not.toBeNull();
    expect(stored?.codeHash).toBe(hashResetCode(capturedCode));
    expect(stored?.codeHash).not.toBe(capturedCode);

    // Wrong code is rejected
    const wrongRes = await request(app).post("/api/auth/reset-password").send({
      email: "reset-user@example.com",
      code: "000000",
      newPassword: "Updated#Password2026!",
    });
    expect(wrongRes.status).toBe(400);

    // Valid code updates password & revokes old refresh sessions
    const resetRes = await request(app).post("/api/auth/reset-password").send({
      email: "reset-user@example.com",
      code: capturedCode,
      newPassword: "Updated#Password2026!",
    });
    expect(resetRes.status).toBe(200);

    const activeRefreshTokens = await RefreshToken.countDocuments({
      revokedAt: { $exists: false },
    });
    expect(activeRefreshTokens).toBe(0);

    // Old password fails, new password succeeds
    const oldLogin = await request(app).post("/api/auth/login").send({
      email: "reset-user@example.com",
      password: "Initial#Password2026!",
    });
    expect(oldLogin.status).toBe(401);

    const newLogin = await request(app).post("/api/auth/login").send({
      email: "reset-user@example.com",
      password: "Updated#Password2026!",
    });
    expect(newLogin.status).toBe(200);
  });
});
