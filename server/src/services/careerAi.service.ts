import { env } from "../config/env.js";
import { getGeminiClient, getModelId } from "../config/gemini.js";
import type { InterviewPrepBrief } from "../models/Application.js";
import { Job } from "../models/Job.js";
import type { IUser } from "../models/User.js";
import { HttpError } from "../utils/HttpError.js";
import { consumeAiQuotaAndResolveKey } from "./aiQuota.service.js";

export interface TailoredBulletsResult {
  bullets: string[];
  keywordsUsed: string[];
}

export type BulletTailorFn = (input: {
  model: string;
  apiKeyOverride?: string;
  user: IUser;
  jobTitle: string;
  company: string;
  description: string;
}) => Promise<TailoredBulletsResult>;

export type InterviewPrepFn = (input: {
  model: string;
  apiKeyOverride?: string;
  user: IUser;
  jobTitle: string;
  company: string;
  tags: string[];
  description: string;
}) => Promise<Omit<InterviewPrepBrief, "generatedAt">>;

const defaultBulletTailor: BulletTailorFn = async ({
  model,
  apiKeyOverride,
  user,
  jobTitle,
  company,
  description,
}) => {
  const ai = getGeminiClient(apiKeyOverride);
  const prompt = [
    "Rewrite 3-4 ATS-friendly impact resume bullets aligned to this job WITHOUT fabricating experience.",
    `Candidate skills: ${user.skills.join(", ")}. Resume: ${user.resumeText.slice(0, 2000)}`,
    `Target Role: ${jobTitle} at ${company}. Description: ${description.slice(0, 2000)}`,
    'Return strict JSON: {"bullets": string[], "keywordsUsed": string[]}',
  ].join("\n");
  const res = await ai.models.generateContent({ model, contents: prompt });
  const raw = (res.text ?? "{}").replace(/```json|```/g, "").trim();
  const parsed = JSON.parse(raw) as Partial<TailoredBulletsResult>;
  return {
    bullets: Array.isArray(parsed.bullets) ? parsed.bullets.slice(0, 4) : [],
    keywordsUsed: Array.isArray(parsed.keywordsUsed) ? parsed.keywordsUsed : [],
  };
};

const defaultInterviewPrep: InterviewPrepFn = async ({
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
    "Generate a Senior Software Engineer technical & system design interview prep brief.",
    `Candidate: ${user.headline}, skills: ${user.skills.join(", ")}.`,
    `Role: ${jobTitle} at ${company} (${tags.join(", ")}). Description: ${description.slice(0, 1800)}`,
    'Return strict JSON: {"summary": string, "technicalTopics": string[], "systemDesignPrompts": string[], "behavioralQuestions": string[]}',
  ].join("\n");
  const res = await ai.models.generateContent({ model, contents: prompt });
  const raw = (res.text ?? "{}").replace(/```json|```/g, "").trim();
  const parsed = JSON.parse(raw) as Partial<Omit<InterviewPrepBrief, "generatedAt">>;
  return {
    summary: parsed.summary || `Interview prep brief for ${jobTitle} at ${company}.`,
    technicalTopics: Array.isArray(parsed.technicalTopics) ? parsed.technicalTopics : tags.slice(0, 5),
    systemDesignPrompts: Array.isArray(parsed.systemDesignPrompts) ? parsed.systemDesignPrompts : [],
    behavioralQuestions: Array.isArray(parsed.behavioralQuestions) ? parsed.behavioralQuestions : [],
  };
};

let activeBulletTailor: BulletTailorFn = defaultBulletTailor;
let activeInterviewPrep: InterviewPrepFn = defaultInterviewPrep;

export function setBulletTailor(fn: BulletTailorFn): void {
  activeBulletTailor = fn;
}
export function resetBulletTailor(): void {
  activeBulletTailor = defaultBulletTailor;
}
export function setInterviewPrepGenerator(fn: InterviewPrepFn): void {
  activeInterviewPrep = fn;
}
export function resetInterviewPrepGenerator(): void {
  activeInterviewPrep = defaultInterviewPrep;
}

export async function tailorResumeBullets(
  user: IUser,
  jobId: string
): Promise<TailoredBulletsResult> {
  const job = await Job.findById(jobId);
  if (!job) throw new HttpError(404, "Job not found");
  const model = env.GEMINI_TEXT_MODEL
    ? getModelId("GEMINI_TEXT_MODEL")
    : getModelId("GEMINI_FAST_MODEL");
  const apiKeyOverride = await consumeAiQuotaAndResolveKey(user);

  return activeBulletTailor({
    model,
    apiKeyOverride,
    user,
    jobTitle: job.title,
    company: job.company,
    description: job.description,
  });
}

export async function generateInterviewPrepForJob(
  user: IUser,
  jobId: string
): Promise<InterviewPrepBrief> {
  const job = await Job.findById(jobId);
  if (!job) throw new HttpError(404, "Job not found");

  try {
    const model = env.GEMINI_TEXT_MODEL
      ? getModelId("GEMINI_TEXT_MODEL")
      : getModelId("GEMINI_FAST_MODEL");
    const apiKeyOverride = await consumeAiQuotaAndResolveKey(user);
    const brief = await activeInterviewPrep({
      model,
      apiKeyOverride,
      user,
      jobTitle: job.title,
      company: job.company,
      tags: job.tags,
      description: job.description,
    });
    return { ...brief, generatedAt: new Date() };
  } catch {
    return {
      summary: `Structured Senior SWE prep brief for ${job.title} at ${job.company}.`,
      technicalTopics: job.tags.length > 0 ? job.tags.slice(0, 5) : user.skills.slice(0, 5),
      systemDesignPrompts: [
        `Design a scalable ${job.tags[0] || "TypeScript/Node.js"} service for ${job.company}'s core product`,
      ],
      behavioralQuestions: [
        "Describe an architectural trade-off you led and its measurable impact.",
      ],
      generatedAt: new Date(),
    };
  }
}
