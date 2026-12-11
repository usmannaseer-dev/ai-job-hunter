import request from "supertest";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { env } from "../src/config/env.js";
import { Job } from "../src/models/Job.js";
import {
  resetAlertHttpFetcher,
  sendHighMatchAlert,
  setAlertHttpFetcher,
} from "../src/services/alert.service.js";
import { resetJobSourceAdapters, setJobSourceAdapters } from "../src/services/scan.service.js";
import { clearMemoryMongo, startMemoryMongo, stopMemoryMongo } from "./setup/mongo.js";

describe("Multi-Source Job Scanner, Cross-Board Dedup & HTTPS Alerts", () => {
  const app = createApp();

  beforeAll(async () => {
    await startMemoryMongo();
  });

  beforeEach(async () => {
    await clearMemoryMongo();
    setJobSourceAdapters([
      {
        name: "remotive",
        fetchJobs: async () => [
          {
            source: "remotive",
            externalId: "rem-1",
            title: "Senior Full Stack Engineer (Next.js + Node.js)",
            company: "Acme Cloud",
            location: "Worldwide Remote",
            isRemote: true,
            salaryMin: 130000,
            salaryMax: 165000,
            salaryText: "$130k - $165k",
            tags: ["React", "Next.js", "TypeScript", "Node.js"],
            description: "Build scalable web apps.",
            url: "https://remotive.com/jobs/1",
            postedAt: new Date(),
          },
        ],
      },
      {
        name: "remoteok",
        fetchJobs: async () => [
          {
            source: "remoteok",
            externalId: "rok-1",
            title: "Senior Full Stack Engineer (Next.js + Node.js)",
            company: "Acme Cloud",
            location: "Remote",
            isRemote: true,
            tags: ["React", "TypeScript", "Docker"],
            description: "Duplicate job across board with alternate apply URL",
            url: "https://remoteok.com/jobs/acme-1",
            postedAt: new Date(),
          },
          {
            source: "remoteok",
            externalId: "rok-2",
            title: "Shopify Plus Lead Developer",
            company: "Commerce Labs",
            location: "US Only Remote",
            isRemote: true,
            salaryMin: 110000,
            salaryMax: 140000,
            tags: ["Shopify", "React", "TypeScript"],
            description: "Lead headless Shopify builds.",
            url: "https://remoteok.com/jobs/2",
            postedAt: new Date(),
          },
        ],
      },
    ]);
  });

  afterEach(() => {
    resetJobSourceAdapters();
    resetAlertHttpFetcher();
  });

  afterAll(async () => {
    await stopMemoryMongo();
  });

  it("merges cross-board duplicate apply URLs via /api/scan/run and filters by remoteRegion", async () => {
    const unauthorized = await request(app).post("/api/scan/run");
    expect(unauthorized.status).toBe(401);

    const scanRes = await request(app)
      .post("/api/scan/run")
      .set("x-scan-secret", env.SCAN_SECRET);
    expect(scanRes.status).toBe(200);
    expect(scanRes.body.run.fetchedCount).toBe(3);
    expect(scanRes.body.run.insertedCount).toBe(2);
    expect(scanRes.body.run.mergedCount).toBe(1);

    const acmeJob = await Job.findOne({ company: "Acme Cloud" });
    expect(acmeJob?.alternateUrls).toContain("https://remoteok.com/jobs/acme-1");

    const agent = request.agent(app);
    await agent.post("/api/auth/register").send({
      email: "hunter@example.com",
      password: "Password123!",
      name: "Job Hunter",
    });

    const usJobs = await agent.get("/api/jobs?remoteRegion=US");
    expect(usJobs.status).toBe(200);
    expect(usJobs.body.jobs).toHaveLength(1);
    expect(usJobs.body.jobs[0].company).toBe("Commerce Labs");
  });

  it("dispatches Telegram and Brevo HTTPS alerts without raw SMTP", async () => {
    const calledUrls: string[] = [];
    env.TELEGRAM_BOT_TOKEN = "mock-tg-token";
    env.TELEGRAM_CHAT_ID = "123456";
    env.BREVO_API_KEY = "mock-brevo-key";
    env.BREVO_SENDER_EMAIL = "alerts@aijobhunter.dev";

    setAlertHttpFetcher(async (url) => {
      calledUrls.push(url);
      return { ok: true, status: 200 };
    });

    const result = await sendHighMatchAlert({
      to: "dev@example.com",
      userName: "Dev",
      matches: [{ title: "Senior Engineer", company: "Acme", score: 92, url: "https://example.com" }],
    });
    expect(result).toEqual({ telegramSent: true, brevoSent: true });
    expect(calledUrls.some((u) => u.includes("api.telegram.org"))).toBe(true);
    expect(calledUrls.some((u) => u.includes("api.brevo.com"))).toBe(true);
  });
});
