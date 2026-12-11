import bcrypt from "bcryptjs";
import { connectDb, disconnectDb } from "../config/db.js";
import { logger } from "../config/logger.js";
import { Application } from "../models/Application.js";
import { Job } from "../models/Job.js";
import { MatchScore } from "../models/MatchScore.js";
import { User, type IUser } from "../models/User.js";
import { computeJobFingerprint } from "../services/scan.service.js";

export const DEMO_EMAIL = "demo@aijobhunter.dev";

const DEMO_JOBS = [
  {
    source: "remotive" as const,
    externalId: "demo-rem-1",
    title: "Staff Full Stack Engineer (Next.js + Node.js)",
    company: "Linearity Cloud",
    location: "Worldwide Remote",
    isRemote: true,
    remoteRegion: "Worldwide" as const,
    isBookmarked: true,
    salaryMin: 155000,
    salaryMax: 195000,
    salaryText: "$155k - $195k",
    tags: ["Next.js", "React", "TypeScript", "Node.js", "MongoDB", "AI"],
    description:
      "Lead architecture for a high-throughput developer intelligence platform built on Next.js 15, TypeScript, and Node.js.",
    url: "https://example.com/jobs/linearity-staff-fullstack",
    score: 94,
    matchedSkills: ["Next.js", "React", "TypeScript", "Node.js", "MongoDB"],
    missingSkills: ["Rust"],
    summary: "Exceptional match on React/Next.js + Node.js architecture and AI product ownership.",
    tailoredPitch:
      "Highlight your production Next.js 15 + Express MVC monorepo and real-time SSE streaming experience.",
    trackerStatus: "interview" as const,
  },
  {
    source: "remoteok" as const,
    externalId: "demo-rok-2",
    title: "Senior Frontend Platform Engineer (React / TypeScript)",
    company: "Vertex Commerce",
    location: "US / Americas Remote",
    isRemote: true,
    remoteRegion: "US" as const,
    isBookmarked: true,
    salaryMin: 140000,
    salaryMax: 175000,
    salaryText: "$140k - $175k",
    tags: ["React", "TypeScript", "Shopify", "Tailwind CSS", "GraphQL"],
    description:
      "Own our headless Shopify Plus storefront and design system serving 2M+ monthly shoppers.",
    url: "https://example.com/jobs/vertex-frontend-platform",
    score: 89,
    matchedSkills: ["React", "TypeScript", "Shopify", "Tailwind CSS"],
    missingSkills: ["Remix"],
    summary: "Strong alignment with headless Shopify & React 19 performance engineering.",
    tailoredPitch: "Emphasize storefront Core Web Vitals gains and modular design systems.",
    trackerStatus: "applied" as const,
  },
  {
    source: "arbeitnow" as const,
    externalId: "demo-arb-3",
    title: "Senior Backend Engineer (Node.js & AI Workflows)",
    company: "Nordic AI Systems",
    location: "Europe / EMEA Remote",
    isRemote: true,
    remoteRegion: "EMEA" as const,
    isBookmarked: true,
    salaryMin: 125000,
    salaryMax: 155000,
    salaryText: "$125k - $155k",
    tags: ["Node.js", "TypeScript", "MongoDB", "LLM", "Express"],
    description:
      "Design resilient AI pipelines, structured LLM outputs, and low-latency REST/SSE APIs.",
    url: "https://example.com/jobs/nordic-ai-backend",
    score: 86,
    matchedSkills: ["Node.js", "TypeScript", "MongoDB", "Express", "LLM"],
    missingSkills: ["Kubernetes"],
    summary: "Great fit for Node.js MVC + Gemini AI workflow engineering.",
    tailoredPitch: "Showcase zero-cost resilient API design, Zod validation, and Atlas M0 optimization.",
    trackerStatus: "saved" as const,
  },
];

export async function ensureDemoWorkspace(): Promise<IUser> {
  let user = await User.findOne({ email: DEMO_EMAIL });
  if (!user) {
    const passwordHash = await bcrypt.hash("DemoRecruiter2026!", 10);
    user = await User.create({
      email: DEMO_EMAIL,
      passwordHash,
      name: "Alex Mercer (Demo)",
      headline: "Senior Software Engineer — React, Next.js, Node.js, TypeScript & AI",
      yearsExperience: 7,
      skills: ["React", "Next.js", "Node.js", "TypeScript", "MongoDB", "Shopify", "Tailwind CSS", "AI"],
      targetRoles: ["Senior Software Engineer", "Staff Full Stack Engineer", "Lead Frontend Engineer"],
      minSalaryUsd: 135000,
      remoteOnly: true,
      resumeText:
        "Senior Software Engineer with 7+ years building React, Next.js, Node.js, TypeScript, MERN, Shopify, and Gemini AI production applications.",
      resumeFileName: "alex-mercer-senior-swe.pdf",
      alertEmailEnabled: true,
      alertMinScore: 80,
    });
  }

  for (const item of DEMO_JOBS) {
    const fingerprint = computeJobFingerprint({ company: item.company, title: item.title });
    const job = await Job.findOneAndUpdate(
      { fingerprint },
      {
        $setOnInsert: {
          source: item.source,
          externalId: item.externalId,
          fingerprint,
          title: item.title,
          company: item.company,
          location: item.location,
          isRemote: item.isRemote,
          remoteRegion: item.remoteRegion,
          isBookmarked: item.isBookmarked,
          salaryMin: item.salaryMin,
          salaryMax: item.salaryMax,
          salaryText: item.salaryText,
          tags: item.tags,
          description: item.description,
          url: item.url,
          postedAt: new Date(),
        },
      },
      { upsert: true, new: true }
    );

    await MatchScore.findOneAndUpdate(
      { userId: user._id, jobId: job._id },
      {
        $setOnInsert: {
          userId: user._id,
          jobId: job._id,
          score: item.score,
          matchedSkills: item.matchedSkills,
          missingSkills: item.missingSkills,
          summary: item.summary,
          tailoredPitch: item.tailoredPitch,
          modelUsed: "demo-seed",
        },
      },
      { upsert: true, new: true }
    );

    await Application.findOneAndUpdate(
      { userId: user._id, jobId: job._id },
      {
        $setOnInsert: {
          userId: user._id,
          jobId: job._id,
          status: item.trackerStatus,
          notes: `Pre-seeded portfolio demo card (${item.trackerStatus}).`,
          ...(item.trackerStatus === "interview"
            ? {
                interviewPrep: {
                  summary: "Prepare for full-stack architecture and Next.js + Node.js scalability deep-dive.",
                  technicalTopics: ["Next.js 15 App Router & RSC", "Express MVC & Zod", "MongoDB Indexing"],
                  systemDesignPrompts: [
                    "Design a multi-source job aggregation & deduplication pipeline under a 512 MB DB cap",
                  ],
                  behavioralQuestions: [
                    "Tell me about a time you shipped a production system with strict zero-cost constraints.",
                  ],
                  generatedAt: new Date(),
                },
              }
            : {}),
        },
      },
      { upsert: true, new: true }
    );
  }

  return user;
}

const isDirectRun = process.argv[1]?.endsWith("seedDemo.ts");
if (isDirectRun) {
  connectDb()
    .then(async (status) => {
      if (status !== "connected") throw new Error("MONGODB_URI required for seedDemo");
      const demoUser = await ensureDemoWorkspace();
      logger.info({ email: demoUser.email }, "Demo recruiter workspace seeded");
      await disconnectDb();
    })
    .catch(async (err) => {
      logger.error({ err }, "Failed to seed demo workspace");
      await disconnectDb();
      process.exit(1);
    });
}
