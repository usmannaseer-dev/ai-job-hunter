import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { ContactMessage } from "../src/models/ContactMessage.js";
import { clearMemoryMongo, startMemoryMongo, stopMemoryMongo } from "./setup/mongo.js";

describe("POST /api/contact", () => {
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

  it("validates and stores contact form messages", async () => {
    const bad = await request(app).post("/api/contact").send({
      name: "A",
      email: "invalid",
      topic: "Hi",
      message: "short",
    });
    expect(bad.status).toBe(400);

    const ok = await request(app).post("/api/contact").send({
      name: "Maya Lin",
      email: "maya@example.com",
      topic: "Hiring / Portfolio Inquiry",
      message: "Loved the architecture of AI Job Hunter. Would love to connect about a Senior SWE role.",
    });
    expect(ok.status).toBe(201);
    expect(ok.body.ok).toBe(true);

    const count = await ContactMessage.countDocuments({});
    expect(count).toBe(1);
  });
});
