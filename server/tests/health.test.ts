import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { connectDb } from "../src/config/db.js";

describe("GET /api/health", () => {
  it("returns ok with pending db when MONGODB_URI is empty", async () => {
    await connectDb("");
    const app = createApp();
    const res = await request(app).get("/api/health");

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      status: "ok",
      service: "ai-job-hunter",
      db: "pending",
    });
  });
});
