import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { resetSourceHealth } from "../src/services/sources/registry.js";
import {
  resetJobSourceAdapters,
  runJobScan,
  setJobSourceAdapters,
} from "../src/services/scan.service.js";
import { clearMemoryMongo, startMemoryMongo, stopMemoryMongo } from "./setup/mongo.js";

describe("Free Job Sources (Jobicy, Himalayas, The Muse) & Health Attribution (Task 3.2)", () => {
  const app = createApp();

  beforeAll(async () => {
    await startMemoryMongo();
  });

  beforeEach(async () => {
    await clearMemoryMongo();
    resetJobSourceAdapters();
    resetSourceHealth();
  });

  afterAll(async () => {
    resetJobSourceAdapters();
    await stopMemoryMongo();
  });

  it("exposes all 7 default job sources with attribution URLs on GET /api/scan/sources", async () => {
    const res = await request(app).get("/api/scan/sources");
    expect(res.status).toBe(200);
    const names = res.body.sources.map((s: { name: string }) => s.name);
    expect(names).toEqual(
      expect.arrayContaining([
        "remotive",
        "remoteok",
        "weworkremotely",
        "arbeitnow",
        "jobicy",
        "himalayas",
        "themuse",
      ])
    );
    for (const s of res.body.sources) {
      expect(s.attributionUrl).toMatch(/^https:\/\//);
      expect(s.requiresAttribution).toBe(true);
    }
  });

  it("tracks per-source ok/error health and deduplicates across Jobicy, Himalayas, and The Muse", async () => {
    setJobSourceAdapters([
      {
        name: "jobicy",
        displayName: "Jobicy",
        attributionUrl: "https://jobicy.com",
        requiresAttribution: true,
        async fetchJobs() {
          return [
            {
              source: "jobicy",
              externalId: "j-1",
              title: "Senior Full Stack Engineer",
              company: "OrbitLabs",
              location: "Worldwide",
              isRemote: true,
              tags: ["TypeScript", "React"],
              description: "Build React and Node.js systems.",
              url: "https://jobicy.com/jobs/1",
              postedAt: new Date(),
            },
          ];
        },
      },
      {
        name: "himalayas",
        displayName: "Himalayas",
        attributionUrl: "https://himalayas.app",
        requiresAttribution: true,
        async fetchJobs() {
          return [
            {
              source: "himalayas",
              externalId: "h-1",
              title: "Senior Full Stack Engineer",
              company: "OrbitLabs",
              location: "Worldwide",
              isRemote: true,
              tags: ["Node.js"],
              description: "Duplicate role across boards.",
              url: "https://himalayas.app/jobs/1",
              postedAt: new Date(),
            },
          ];
        },
      },
      {
        name: "themuse",
        displayName: "The Muse",
        attributionUrl: "https://www.themuse.com",
        requiresAttribution: true,
        async fetchJobs() {
          throw new Error("Simulated upstream 503");
        },
      },
    ]);

    const run = await runJobScan("manual");
    expect(run.insertedCount).toBe(1);
    expect(run.mergedCount).toBe(1);
    expect(run.errorMessages).toHaveLength(1);

    const healthRes = await request(app).get("/api/scan/sources");
    expect(healthRes.status).toBe(200);
    const jobicy = healthRes.body.sources.find((s: { name: string }) => s.name === "jobicy");
    const muse = healthRes.body.sources.find((s: { name: string }) => s.name === "themuse");
    expect(jobicy.lastStatus).toBe("ok");
    expect(jobicy.lastCount).toBe(1);
    expect(muse.lastStatus).toBe("error");
    expect(muse.lastError).toContain("503");
  });
});
