import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { connectDb } from "../src/config/db.js";
import { connectRedis } from "../src/config/redis.js";

describe("GET /api/health", () => {
  it("returns ok with pending db and redis when env vars are empty", async () => {
    await connectDb("");
    await connectRedis("");

    const app = createApp();
    const res = await request(app).get("/api/health");

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      status: "ok",
      db: "pending",
      redis: "pending",
    });
  });

  it("returns 404 on unknown route", async () => {
    const app = createApp();
    const res = await request(app).get("/api/does-not-exist");

    expect(res.status).toBe(404);
    expect(res.body).toHaveProperty("error");
  });
});
