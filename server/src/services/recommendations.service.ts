import { Application } from "../models/Application.js";
import { Job, type IJob } from "../models/Job.js";
import { MatchScore } from "../models/MatchScore.js";
import type { IUser } from "../models/User.js";
import { toJobView, type JobView } from "../views/job.view.js";
import { extractSkillsFromText } from "./resume.service.js";

export interface MatchScoreBreakdown {
  skillsScore: number;
  roleScore: number;
  locationScore: number;
  salaryScore: number;
}

export interface ProfileMatchResult {
  score: number;
  breakdown: MatchScoreBreakdown;
  matchedSkills: string[];
  missingSkills: string[];
  reasons: string[];
}

export interface JobRecommendation extends JobView {
  recommendationScore: number;
  aiMatchScore: number | null;
  breakdown: MatchScoreBreakdown;
  matchedSkills: string[];
  missingSkills: string[];
  reasons: string[];
}

/**
 * Deterministic, zero-key explainable profile matcher combining Career DNA skills,
 * target role alignment, remote/region fit, and salary eligibility.
 */
export function computeProfileMatch(
  user: Pick<
    IUser,
    "skills" | "targetRoles" | "headline" | "remoteOnly" | "minSalaryUsd" | "careerDna"
  >,
  job: Pick<
    IJob,
    "title" | "tags" | "description" | "isRemote" | "remoteRegion" | "salaryMin" | "salaryMax"
  >
): ProfileMatchResult {
  const dnaSkills = (user.careerDna?.projects ?? []).flatMap((p) => p.techStack ?? []);
  const userSkillsLower = new Set([...user.skills, ...dnaSkills].map((s) => s.toLowerCase()));
  const jobSkillSet = Array.from(
    new Set([...job.tags, ...extractSkillsFromText(`${job.title} ${job.description}`)])
  );

  const matchedSkills: string[] = [];
  const missingSkills: string[] = [];
  const seenLower = new Set<string>();

  for (const skill of jobSkillSet) {
    const key = skill.toLowerCase();
    if (seenLower.has(key)) continue;
    seenLower.add(key);
    if (userSkillsLower.has(key)) {
      matchedSkills.push(skill);
    } else {
      missingSkills.push(skill);
    }
  }

  let skillsScore = 0;
  let roleScore = 0;
  let locationScore = 0;
  let salaryScore = 0;
  const reasons: string[] = [];

  // 1. Skill overlap (up to 55 pts)
  if (jobSkillSet.length > 0) {
    const overlapRatio = matchedSkills.length / Math.min(jobSkillSet.length, 6);
    skillsScore = Math.min(55, Math.round(overlapRatio * 55));
    if (matchedSkills.length > 0) {
      reasons.push(
        `Matches ${matchedSkills.length} verified skills (${matchedSkills.slice(0, 3).join(", ")})`
      );
    }
  } else {
    skillsScore = 20;
  }

  // 2. Role / headline alignment (up to 20 pts)
  const titleLower = job.title.toLowerCase();
  const roleTargets = [user.headline, ...user.targetRoles].filter(Boolean);
  const roleWords = Array.from(
    new Set(
      roleTargets
        .join(" ")
        .toLowerCase()
        .split(/\W+/)
        .filter((w) => w.length >= 4 && !["with", "from", "that", "this"].includes(w))
    )
  );
  const roleHits = roleWords.filter((w) => titleLower.includes(w));
  if (roleHits.length > 0) {
    roleScore = Math.min(20, roleHits.length * 7);
    reasons.push("Title aligns with your target roles");
  }

  // 3. Remote & region preference (up to 10 pts)
  const preferredRegions = user.careerDna?.preferredRegions ?? ["Worldwide"];
  const jobRegion = job.remoteRegion ?? "Worldwide";
  if (job.isRemote) {
    const regionMatch =
      preferredRegions.includes("Worldwide") ||
      jobRegion === "Worldwide" ||
      preferredRegions.includes(jobRegion);
    locationScore = regionMatch ? 10 : 6;
    if (regionMatch) reasons.push(`Remote fit (${jobRegion})`);
  } else if (!user.remoteOnly) {
    locationScore = 5;
  }

  // 4. Salary fit (up to 15 pts)
  const jobTopSalary = job.salaryMax ?? job.salaryMin ?? 0;
  if (user.minSalaryUsd > 0 && jobTopSalary > 0) {
    if (jobTopSalary >= user.minSalaryUsd) {
      salaryScore = 15;
      reasons.push(`Meets salary target ($${user.minSalaryUsd.toLocaleString()}+)`);
    } else if (jobTopSalary >= user.minSalaryUsd * 0.85) {
      salaryScore = 7;
    }
  } else {
    salaryScore = 8;
  }

  const score = skillsScore + roleScore + locationScore + salaryScore;

  return {
    score: Math.min(100, Math.max(0, Math.round(score))),
    breakdown: { skillsScore, roleScore, locationScore, salaryScore },
    matchedSkills: matchedSkills.slice(0, 8),
    missingSkills: missingSkills.slice(0, 6),
    reasons,
  };
}

export async function getRecommendedJobsForUser(
  user: IUser,
  limit = 10
): Promise<JobRecommendation[]> {
  const [rejectedApps, candidates] = await Promise.all([
    Application.find({ userId: user._id, status: "rejected" }).select("jobId").lean(),
    Job.find({}).sort({ postedAt: -1 }).limit(200),
  ]);

  const rejectedIds = new Set(rejectedApps.map((a) => String(a.jobId)));
  const eligible = candidates.filter((j) => !rejectedIds.has(String(j._id)));

  const aiScores =
    eligible.length > 0
      ? await MatchScore.find({
          userId: user._id,
          jobId: { $in: eligible.map((j) => j._id) },
        }).lean()
      : [];
  const aiMap = new Map(aiScores.map((m) => [String(m.jobId), m.score]));

  const ranked: JobRecommendation[] = eligible.map((job) => {
    const profileMatch = computeProfileMatch(user, job);
    const aiMatchScore = aiMap.get(String(job._id)) ?? null;
    const blended =
      aiMatchScore !== null
        ? Math.round(aiMatchScore * 0.65 + profileMatch.score * 0.35)
        : profileMatch.score;

    return {
      ...toJobView(job),
      recommendationScore: blended,
      aiMatchScore,
      breakdown: profileMatch.breakdown,
      matchedSkills: profileMatch.matchedSkills,
      missingSkills: profileMatch.missingSkills,
      reasons: profileMatch.reasons,
    };
  });

  ranked.sort((a, b) => b.recommendationScore - a.recommendationScore);
  return ranked.slice(0, Math.min(30, Math.max(1, limit)));
}
