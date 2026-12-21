import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { extractCsrfToken } from "./setup/csrf.js";
import { clearMemoryMongo, startMemoryMongo, stopMemoryMongo } from "./setup/mongo.js";

const app = createApp();

describe("Career DNA Profile API (Priority 2A)", () => {
  beforeAll(async () => {
    await startMemoryMongo();
  });

  beforeEach(async () => {
    await clearMemoryMongo();
  });

  afterAll(async () => {
    await stopMemoryMongo();
  });

  it("saves verified experience, projects, goals, computes completeness, and isolates per user", async () => {
    const aliceReg = await request(app).post("/api/auth/register").send({
      name: "Alice Engineer",
      email: "alice-dna@example.com",
      password: "Password123!",
    });
    expect(aliceReg.status).toBe(201);
    const aliceCookies = aliceReg.headers["set-cookie"];
    const aliceCsrf = extractCsrfToken(aliceReg);

    const bobReg = await request(app).post("/api/auth/register").send({
      name: "Bob Engineer",
      email: "bob-dna@example.com",
      password: "Password123!",
    });
    expect(bobReg.status).toBe(201);
    const bobCookies = bobReg.headers["set-cookie"];

    const patchRes = await request(app)
      .patch("/api/profile/career-dna")
      .set("Cookie", aliceCookies)
      .set("x-csrf-token", aliceCsrf)
      .send({
      experience: [
        {
          company: "Vercel",
          role: "Senior Frontend Engineer",
          period: "2023-2026",
          highlights: ["Cut LCP by 38% across marketing and dashboard routes"],
        },
      ],
      projects: [
        {
          name: "AI Job Hunter",
          summary: "Open-source career OS with hybrid RAG",
          techStack: ["Next.js", "TypeScript", "MongoDB"],
        },
      ],
      achievements: ["Led migration to React 19 with zero regressions"],
      education: [{ institution: "FAST NUCES", degree: "BS Computer Science", year: "2020" }],
      certifications: ["AWS Solutions Architect"],
      careerGoals: "Targeting remote Staff Full-Stack and AI engineering roles worldwide.",
      preferredRegions: ["Worldwide", "EMEA"],
      workAuthorization: "Remote Worldwide Contractor",
    });

    expect(patchRes.status).toBe(200);
    expect(patchRes.body.completenessScore).toBeGreaterThanOrEqual(80);
    expect(patchRes.body.careerDna.experience).toHaveLength(1);
    expect(patchRes.body.careerDna.projects[0].name).toBe("AI Job Hunter");

    // Per-user isolation: Bob must see empty Career DNA
    const bobGet = await request(app).get("/api/profile/career-dna").set("Cookie", bobCookies);
    expect(bobGet.status).toBe(200);
    expect(bobGet.body.careerDna.experience).toHaveLength(0);
    expect(bobGet.body.careerDna.projects).toHaveLength(0);
  });
});
