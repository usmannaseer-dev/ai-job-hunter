import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { Job } from "../src/models/Job.js";
import { clearMemoryMongo, startMemoryMongo, stopMemoryMongo } from "./setup/mongo.js";

describe("Job Filters, Search, Pagination & Posted Within (Task 3.3)", () => {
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

  it("filters by postedWithin (24h/7d/30d) and paginates with totalPages", async () => {
    const agent = request.agent(app);
    await agent.post("/api/auth/register").send({
      email: "filters@example.com",
      password: "Password123!",
      name: "Filter Tester",
    });

    const now = Date.now();
    const hour = 60 * 60 * 1000;
    const day = 24 * hour;

    await Job.create([
      {
        source: "jobicy",
        externalId: "f-1",
        fingerprint: "fp-f-1",
        title: "Fresh React Engineer",
        company: "Alpha",
        location: "Worldwide",
        remoteRegion: "Worldwide",
        tags: ["React"],
        url: "https://example.com/f1",
        postedAt: new Date(now - 2 * hour),
      },
      {
        source: "himalayas",
        externalId: "f-2",
        fingerprint: "fp-f-2",
        title: "Recent Node Engineer",
        company: "Beta",
        location: "EMEA",
        remoteRegion: "EMEA",
        tags: ["Node.js"],
        url: "https://example.com/f2",
        postedAt: new Date(now - 4 * day),
      },
      {
        source: "themuse",
        externalId: "f-3",
        fingerprint: "fp-f-3",
        title: "Older TypeScript Engineer",
        company: "Gamma",
        location: "US",
        remoteRegion: "US",
        tags: ["TypeScript"],
        url: "https://example.com/f3",
        postedAt: new Date(now - 20 * day),
      },
    ]);

    const within24h = await agent.get("/api/jobs?postedWithin=24h");
    expect(within24h.status).toBe(200);
    expect(within24h.body.total).toBe(1);
    expect(within24h.body.jobs[0].title).toBe("Fresh React Engineer");

    const within7d = await agent.get("/api/jobs?postedWithin=7d");
    expect(within7d.status).toBe(200);
    expect(within7d.body.total).toBe(2);

    const page1 = await agent.get("/api/jobs?page=1&limit=2");
    expect(page1.status).toBe(200);
    expect(page1.body.jobs).toHaveLength(2);
    expect(page1.body.total).toBe(3);
    expect(page1.body.totalPages).toBe(2);

    const page2 = await agent.get("/api/jobs?page=2&limit=2");
    expect(page2.status).toBe(200);
    expect(page2.body.jobs).toHaveLength(1);
    expect(page2.body.jobs[0].title).toBe("Older TypeScript Engineer");
  });
});
