import { env } from "../config/env.js";
import { getGeminiClient, getModelId } from "../config/gemini.js";
import { Job } from "../models/Job.js";
import { MatchScore, type IMatchScore } from "../models/MatchScore.js";
import type { IUser } from "../models/User.js";
import { HttpError } from "../utils/HttpError.js";
import { consumeAiQuotaAndResolveKey } from "./aiQuota.service.js";

export interface MatchAnalysis {
  score: number;
  matchedSkills: string[];
  missingSkills: string[];
  summary: string;
  tailoredPitch: string;
}

export type MatchScorer = (input: {
  model: string;
  apiKeyOverride?: string;
  user: IUser;
  jobTitle: string;
  company: string;
  tags: string[];
  description: string;
}) => Promise<MatchAnalysis>;

const defaultMatchScorer: MatchScorer = async ({
  model,
  apiKeyOverride,
  user,
  jobTitle,
  company,
  tags,
  description,
}) => {
  const ai = getGeminiClient(apiKeyOverride);
  const prompt = [
    `Evaluate how well this candidate matches the Senior Software Engineer role.`,
    `Candidate: ${user.headline}, ${user.yearsExperience} yrs exp, skills: ${user.skills.join(", ")}.`,
    `Resume excerpt: ${user.resumeText.slice(0, 2000)}`,
    `Job: ${jobTitle} at ${company}. Tags: ${tags.join(", ")}.`,
    `Description: ${description.slice(0, 2500)}`,
    `Return strict JSON: {"score": 0-100, "matchedSkills": [], "missingSkills": [], "summary": "", "tailoredPitch": ""}`,
  ].join("\n");

  const res = await ai.models.generateContent({ model, contents: prompt });
  const raw = (res.text ?? "{}").replace(/```json|```/g, "").trim();
  const parsed = JSON.parse(raw) as Partial<MatchAnalysis>;

  return {
    score: Math.min(100, Math.max(0, Math.round(Number(parsed.score ?? 50)))),
    matchedSkills: Array.isArray(parsed.matchedSkills) ? parsed.matchedSkills : [],
    missingSkills: Array.isArray(parsed.missingSkills) ? parsed.missingSkills : [],
    summary: parsed.summary || "Match evaluated against candidate profile.",
    tailoredPitch: parsed.tailoredPitch || "",
  };
};

let activeScorer: MatchScorer = defaultMatchScorer;

export function setMatchScorer(scorer: MatchScorer): void {
  activeScorer = scorer;
}

export function resetMatchScorer(): void {
  activeScorer = defaultMatchScorer;
}

export async function scoreJobForUser(user: IUser, jobId: string): Promise<IMatchScore> {
  const job = await Job.findById(jobId);
  if (!job) throw new HttpError(404, "Job not found");

  const model = env.GEMINI_FAST_MODEL
    ? getModelId("GEMINI_FAST_MODEL")
    : getModelId("GEMINI_TEXT_MODEL");

  const apiKeyOverride = await consumeAiQuotaAndResolveKey(user);

  const analysis = await activeScorer({
    model,
    apiKeyOverride,
    user,
    jobTitle: job.title,
    company: job.company,
    tags: job.tags,
    description: job.description,
  });

  return MatchScore.findOneAndUpdate(
    { userId: user._id, jobId: job._id },
    {
      userId: user._id,
      jobId: job._id,
      ...analysis,
      modelUsed: model,
    },
    { upsert: true, new: true }
  );
}
