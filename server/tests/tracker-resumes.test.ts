import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { Job } from "../src/models/Job.js";
import { extractCsrfToken } from "./setup/csrf.js";
import { clearMemoryMongo, startMemoryMongo, stopMemoryMongo } from "./setup/mongo.js";

const app = createApp();

describe("Smart Application Tracker (Phase B) & Resume Version Manager (Phase C)", () => {
  beforeAll(async () => {
    await startMemoryMongo();
  });

  beforeEach(async () => {
    await clearMemoryMongo();
  });

  afterAll(async () => {
    await stopMemoryMongo();
  });

  it("saves recruiter details, reminders, follow-up draft, and manages versioned resumes with IDOR protection", async () => {
    const aliceReg = await request(app).post("/api/auth/register").send({
      name: "Alice SWE",
      email: "alice-os@example.com",
      password: "Password123!",
    });
    const aliceCookies = aliceReg.headers["set-cookie"];
    const aliceCsrf = extractCsrfToken(aliceReg);

    const bobReg = await request(app).post("/api/auth/register").send({
      name: "Bob SWE",
      email: "bob-os@example.com",
      password: "Password123!",
    });
    const bobCookies = bobReg.headers["set-cookie"];
    const bobCsrf = extractCsrfToken(bobReg);

    const job = await Job.create({
      source: "remotive",
      externalId: "job-os-1",
      fingerprint: "fp-os-1",
      title: "Senior Full-Stack Engineer",
      company: "Linear",
      location: "Remote Worldwide",
      remoteRegion: "Worldwide",
      remote: true,
      url: "https://example.com/linear-swe",
      tags: ["React", "TypeScript", "Node.js"],
      description: "Build fast TypeScript and React systems.",
      publishedAt: new Date(),
    });

    // Phase B: Create application + update recruiter/reminder + generate follow-up
    const createAppRes = await request(app)
      .post("/api/tracker")
      .set("Cookie", aliceCookies)
      .set("x-csrf-token", aliceCsrf)
      .send({
        jobId: String(job._id),
        status: "applied",
        notes: "Applied via referral",
      });
    expect(createAppRes.status).toBe(201);
    const appId = createAppRes.body.application.id;

    const nextDate = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString();
    const patchRes = await request(app)
      .patch(`/api/tracker/${appId}`)
      .set("Cookie", aliceCookies)
      .set("x-csrf-token", aliceCsrf)
      .send({
        recruiterName: "Maya Lin",
        recruiterEmail: "maya@linear.app",
        reminderNote: "Follow up on technical screen availability",
        nextFollowUpAt: nextDate,
      });
    expect(patchRes.status).toBe(200);
    expect(patchRes.body.application.recruiterName).toBe("Maya Lin");

    const remindersRes = await request(app)
      .get("/api/tracker/reminders")
      .set("Cookie", aliceCookies);
    expect(remindersRes.status).toBe(200);
    expect(remindersRes.body.reminders).toHaveLength(1);

    const followUpRes = await request(app)
      .post(`/api/tracker/${appId}/follow-up`)
      .set("Cookie", aliceCookies)
      .set("x-csrf-token", aliceCsrf)
      .send({});
    expect(followUpRes.status).toBe(200);
    expect(followUpRes.body.followUpDraft).toContain("Linear");

    // Phase C: Create resume snapshot + tailor for job + IDOR check
    const createVer = await request(app)
      .post("/api/resumes")
      .set("Cookie", aliceCookies)
      .set("x-csrf-token", aliceCsrf)
      .send({
        label: "Staff Frontend Snapshot",
        bullets: ["Shipped React 19 design system used by 12 engineers"],
      });
    expect(createVer.status).toBe(201);
    const versionId = createVer.body.version.id;

    const tailorVer = await request(app)
      .post(`/api/resumes/tailor/${String(job._id)}`)
      .set("Cookie", aliceCookies)
      .set("x-csrf-token", aliceCsrf)
      .send({});
    expect(tailorVer.status).toBe(201);
    expect(tailorVer.body.version.company).toBe("Linear");

    // Bob cannot delete Alice's resume version
    const bobDelete = await request(app)
      .delete(`/api/resumes/${versionId}`)
      .set("Cookie", bobCookies)
      .set("x-csrf-token", bobCsrf);
    expect(bobDelete.status).toBe(404);

    // Company intelligence & explainable match breakdown
    const intelRes = await request(app)
      .post("/api/ai-tools/company-intel")
      .set("Cookie", aliceCookies)
      .set("x-csrf-token", aliceCsrf)
      .send({ company: "Linear" });
    expect(intelRes.status).toBe(200);
    expect(intelRes.body.openRolesCount).toBe(1);
    expect(intelRes.body.topTechStack.length).toBeGreaterThan(0);

    const recRes = await request(app)
      .get("/api/jobs/recommendations")
      .set("Cookie", aliceCookies);
    expect(recRes.status).toBe(200);
    expect(recRes.body.recommendations[0].breakdown).toBeDefined();
  });
});
