import type { Request, Response } from "express";
import { Job } from "../models/Job.js";
import { MatchScore } from "../models/MatchScore.js";
import { importJobFromUrl } from "../services/jobImport.service.js";
import { findSimilarJobs, semanticSearchJobs } from "../services/rag/semanticJobs.js";
import { getRecommendedJobsForUser } from "../services/recommendations.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { HttpError } from "../utils/HttpError.js";
import { getParamString } from "../utils/params.js";
import { escapeRegex } from "../utils/ssrf.js";
import { toJobView } from "../views/job.view.js";

export const listJobs = asyncHandler(async (req: Request, res: Response) => {
  const q = typeof req.query.q === "string" ? req.query.q.trim() : "";
  const source = typeof req.query.source === "string" ? req.query.source.trim() : "";
  const tag = typeof req.query.tag === "string" ? req.query.tag.trim() : "";
  const remoteRegion =
    typeof req.query.remoteRegion === "string" ? req.query.remoteRegion.trim() : "";
  const postedWithin =
    typeof req.query.postedWithin === "string" ? req.query.postedWithin.trim() : "";
  const remote = req.query.remote === "true";
  const minSalary = Number(req.query.minSalary ?? 0);
  const page = Math.max(1, Number(req.query.page ?? 1));
  const limit = Math.min(50, Math.max(1, Number(req.query.limit ?? 20)));

  const filter: Record<string, unknown> = {};
  if (q) {
    const safeQ = escapeRegex(q);
    filter.$or = [
      { title: { $regex: safeQ, $options: "i" } },
      { company: { $regex: safeQ, $options: "i" } },
      { tags: { $regex: safeQ, $options: "i" } },
    ];
  }
  if (source) filter.source = source;
  if (tag) filter.tags = { $regex: escapeRegex(tag), $options: "i" };
  if (remoteRegion) filter.remoteRegion = remoteRegion;
  if (remote) filter.isRemote = true;
  if (postedWithin) {
    const windowMsMap: Record<string, number> = {
      "24h": 24 * 60 * 60 * 1000,
      "7d": 7 * 24 * 60 * 60 * 1000,
      "14d": 14 * 24 * 60 * 60 * 1000,
      "30d": 30 * 24 * 60 * 60 * 1000,
    };
    const ms = windowMsMap[postedWithin];
    if (ms) {
      filter.postedAt = { $gte: new Date(Date.now() - ms) };
    }
  }
  if (Number.isFinite(minSalary) && minSalary > 0) {
    filter.salaryMax = { $gte: minSalary };
  }

  const [jobs, total] = await Promise.all([
    Job.find(filter)
      .sort({ postedAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Job.countDocuments(filter),
  ]);

  let scoreMap = new Map<string, number>();
  if (req.user && jobs.length > 0) {
    const scores = await MatchScore.find({
      userId: req.user._id,
      jobId: { $in: jobs.map((j) => j._id) },
    }).lean();
    scoreMap = new Map(scores.map((s) => [String(s.jobId), s.score]));
  }

  res.json({
    jobs: jobs.map((j) => ({
      ...toJobView(j),
      matchScore: scoreMap.get(String(j._id)) ?? null,
    })),
    total,
    page,
    limit,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  });
});

export const getJob = asyncHandler(async (req: Request, res: Response) => {
  const job = await Job.findById(getParamString(req));
  if (!job) throw new HttpError(404, "Job not found");
  res.json({ job: toJobView(job) });
});

export const listRecommendations = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw new HttpError(401, "Authentication required");
  const limit = Math.min(30, Math.max(1, Number(req.query.limit ?? 10)));
  const recommendations = await getRecommendedJobsForUser(req.user, limit);
  res.json({ recommendations });
});

export const semanticSearch = asyncHandler(async (req: Request, res: Response) => {
  const q = typeof req.query.q === "string" ? req.query.q.trim() : "";
  const limit = Math.min(25, Math.max(1, Number(req.query.limit ?? 10)));
  const results = await semanticSearchJobs(q, limit);
  res.json({ results });
});

export const getSimilarJobs = asyncHandler(async (req: Request, res: Response) => {
  const limit = Math.min(15, Math.max(1, Number(req.query.limit ?? 5)));
  const similar = await findSimilarJobs(getParamString(req), limit);
  res.json({ similar });
});

export const importUrl = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw new HttpError(401, "Authentication required");
  const result = await importJobFromUrl({
    user: req.user,
    url: req.body.url,
    autoScore: req.body.autoScore,
  });
  res.status(201).json({
    job: { ...toJobView(result.job), matchScore: result.matchScore },
    applicationId: result.applicationId,
  });
});

export const getInsights = asyncHandler(async (req: Request, res: Response) => {
  const [totalJobs, bySource, topTags, salaryStats, topCompanies, byRegion] = await Promise.all([
    Job.countDocuments({}),
    Job.aggregate<{ _id: string; count: number }>([
      { $group: { _id: "$source", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]),
    Job.aggregate<{ _id: string; count: number }>([
      { $unwind: "$tags" },
      { $group: { _id: { $toLower: "$tags" }, count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 15 },
    ]),
    Job.aggregate<{ avgMin: number; avgMax: number; countWithSalary: number }>([
      { $match: { salaryMin: { $gt: 0 } } },
      {
        $group: {
          _id: null,
          avgMin: { $avg: "$salaryMin" },
          avgMax: { $avg: "$salaryMax" },
          countWithSalary: { $sum: 1 },
        },
      },
    ]),
    Job.aggregate<{ _id: string; count: number }>([
      { $match: { company: { $exists: true, $ne: "" } } },
      { $group: { _id: "$company", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 8 },
    ]),
    Job.aggregate<{ _id: string; count: number }>([
      { $group: { _id: { $ifNull: ["$remoteRegion", "Worldwide"] }, count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]),
  ]);

  const userSkills = new Set<string>(
    [
      ...(req.user?.skills ?? []),
      ...(req.user?.careerDna?.projects ?? []).flatMap((p) => p.techStack ?? []),
    ].map((s) => s.toLowerCase())
  );

  const careerGaps = topTags
    .filter((t) => t._id && !userSkills.has(t._id.toLowerCase()))
    .slice(0, 6)
    .map((t, index) => ({
      skill: t._id,
      demandCount: t.count,
      priority: index < 2 ? ("high" as const) : index < 4 ? ("medium" as const) : ("low" as const),
    }));

  res.json({
    totalJobs,
    bySource: bySource.map((s) => ({ source: s._id, count: s.count })),
    topSkills: topTags.slice(0, 10).map((t) => ({ skill: t._id, count: t.count })),
    topCompanies: topCompanies.map((c) => ({ company: c._id, count: c.count })),
    byRegion: byRegion.map((r) => ({ region: r._id, count: r.count })),
    careerGaps,
    salary: {
      avgMinUsd: Math.round(salaryStats[0]?.avgMin ?? 0),
      avgMaxUsd: Math.round(salaryStats[0]?.avgMax ?? 0),
      jobsWithSalary: salaryStats[0]?.countWithSalary ?? 0,
    },
  });
});
