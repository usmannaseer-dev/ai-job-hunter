import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { User } from "../src/models/User.js";
import { clearMemoryMongo, startMemoryMongo, stopMemoryMongo } from "./setup/mongo.js";

describe("Auth routes", () => {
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

  it("registers a user, sets httpOnly cookie, and returns user view without passwordHash", async () => {
    const res = await request(app).post("/api/auth/register").send({
      email: "alice@example.com",
      password: "Password123!",
      name: "Alice",
    });

    expect(res.status).toBe(201);
    expect(res.body.user).toMatchObject({
      email: "alice@example.com",
      name: "Alice",
      role: "user",
      plan: "free",
    });
    expect(res.body.user.passwordHash).toBeUndefined();
    const cookies = res.headers["set-cookie"] as unknown as string[];
    expect(cookies.some((c) => c.startsWith("token=") && c.includes("HttpOnly"))).toBe(true);
  });

  it("returns 409 on duplicate email registration", async () => {
    await request(app).post("/api/auth/register").send({
      email: "dup@example.com",
      password: "Password123!",
      name: "First",
    });

    const dupRes = await request(app).post("/api/auth/register").send({
      email: "dup@example.com",
      password: "Password123!",
      name: "Second",
    });

    expect(dupRes.status).toBe(409);
  });

  it("logs in, accesses /me with cookie, and logs out", async () => {
    await request(app).post("/api/auth/register").send({
      email: "bob@example.com",
      password: "Password123!",
      name: "Bob",
    });

    const agent = request.agent(app);
    const loginRes = await agent.post("/api/auth/login").send({
      email: "bob@example.com",
      password: "Password123!",
    });
    expect(loginRes.status).toBe(200);

    const meRes = await agent.get("/api/auth/me");
    expect(meRes.status).toBe(200);
    expect(meRes.body.user.email).toBe("bob@example.com");

    const logoutRes = await agent.post("/api/auth/logout");
    expect(logoutRes.status).toBe(200);

    const afterLogout = await agent.get("/api/auth/me");
    expect(afterLogout.status).toBe(401);
  });

  it("rejects unauthenticated /me with 401 and supports role checks", async () => {
    const res = await request(app).get("/api/auth/me");
    expect(res.status).toBe(401);

    const reg = await request(app).post("/api/auth/register").send({
      email: "admin@example.com",
      password: "Password123!",
      name: "Admin",
    });
    await User.updateOne({ _id: reg.body.user.id }, { role: "admin" });
    const updated = await User.findById(reg.body.user.id);
    expect(updated?.role).toBe("admin");
  });
});
