import { z } from "zod";
import { delimitUntrusted, UNTRUSTED_DATA_SYSTEM_RULE } from "./promptSanitizer.js";

export const PROMPT_VERSIONS = {
  matchScore: "match-v1",
  tailorBullets: "bullets-v1",
  interviewPrep: "interview-v1",
  jdAnalysis: "jd-v1",
  careerCoach: "coach-v1",
} as const;

export const matchScoreSchema = z.object({
  score: z.coerce.number().min(0).max(100),
  matchedSkills: z.array(z.string()).default([]),
  missingSkills: z.array(z.string()).default([]),
  summary: z.string().min(1),
  tailoredPitch: z.string().default(""),
});

export const tailorBulletsSchema = z.object({
  bullets: z.array(z.string().min(5)).min(1).max(6),
  keywordsUsed: z.array(z.string()).default([]),
});

export const interviewPrepSchema = z.object({
  summary: z.string().min(1),
  technicalTopics: z.array(z.string()).default([]),
  systemDesignPrompts: z.array(z.string()).default([]),
  behavioralQuestions: z.array(z.string()).default([]),
});

export const jdAnalysisSchema = z.object({
  seniority: z.string().min(1),
  redFlags: z.array(z.string()).default([]),
  mustHaveSkills: z.array(z.string()).default([]),
  niceToHaveSkills: z.array(z.string()).default([]),
  salaryEstimateUsd: z.string().default("Not specified"),
  summary: z.string().min(1),
});

export function buildMatchScorePrompt(input: {
  headline: string;
  yearsExperience: number;
  skills: string[];
  resumeText: string;
  jobTitle: string;
  company: string;
  tags: string[];
  description: string;
}) {
  return {
    version: PROMPT_VERSIONS.matchScore,
    system: [
      "You are an objective Senior Software Engineer hiring evaluator.",
      UNTRUSTED_DATA_SYSTEM_RULE,
    ].join("\n\n"),
    prompt: [
      "Evaluate how well the candidate matches the target job.",
      `Candidate headline: ${input.headline} (${input.yearsExperience} yrs exp).`,
      `Candidate skills: ${input.skills.join(", ")}.`,
      delimitUntrusted("candidate_cv", input.resumeText || "No resume uploaded.", 2500),
      `Target role: ${input.jobTitle} at ${input.company}. Tags: ${input.tags.join(", ")}.`,
      delimitUntrusted("job_description", input.description, 2800),
    ].join("\n\n"),
    schema: matchScoreSchema,
    schemaHint:
      '{"score": 0-100, "matchedSkills": ["..."], "missingSkills": ["..."], "summary": "...", "tailoredPitch": "..."}',
  };
}

export function buildTailorBulletsPrompt(input: {
  headline: string;
  skills: string[];
  resumeText: string;
  jobTitle: string;
  company: string;
  description: string;
}) {
  return {
    version: PROMPT_VERSIONS.tailorBullets,
    system: [
      "You are an ATS resume editor for Senior Software Engineers.",
      "Rewrite 3-4 impact bullets grounded strictly in the candidate's real CV and skills. Never invent employers, metrics, or skills absent from the CV.",
      UNTRUSTED_DATA_SYSTEM_RULE,
    ].join("\n\n"),
    prompt: [
      `Candidate headline: ${input.headline}. Verified skills: ${input.skills.join(", ")}.`,
      delimitUntrusted("candidate_cv", input.resumeText || "No resume uploaded.", 2500),
      `Target job: ${input.jobTitle} at ${input.company}.`,
      delimitUntrusted("job_description", input.description, 2500),
    ].join("\n\n"),
    schema: tailorBulletsSchema,
    schemaHint: '{"bullets": ["..."], "keywordsUsed": ["..."]}',
  };
}

export function buildInterviewPrepPrompt(input: {
  headline: string;
  skills: string[];
  jobTitle: string;
  company: string;
  tags: string[];
  description: string;
}) {
  return {
    version: PROMPT_VERSIONS.interviewPrep,
    system: [
      "You are a Staff Software Engineer interview coach.",
      "Generate a focused technical, system design, and behavioral prep brief tailored to the role.",
      UNTRUSTED_DATA_SYSTEM_RULE,
    ].join("\n\n"),
    prompt: [
      `Candidate: ${input.headline}, skills: ${input.skills.join(", ")}.`,
      `Target interview: ${input.jobTitle} at ${input.company}. Tags: ${input.tags.join(", ")}.`,
      delimitUntrusted("job_description", input.description, 2500),
    ].join("\n\n"),
    schema: interviewPrepSchema,
    schemaHint:
      '{"summary": "...", "technicalTopics": ["..."], "systemDesignPrompts": ["..."], "behavioralQuestions": ["..."]}',
  };
}

export function buildJdAnalysisPrompt(input: {
  jobTitle: string;
  company: string;
  description: string;
}) {
  return {
    version: PROMPT_VERSIONS.jdAnalysis,
    system: [
      "You are a candid technical recruiter analyzing a job description for seniority, red flags, required skills, and realistic US/remote salary band.",
      UNTRUSTED_DATA_SYSTEM_RULE,
    ].join("\n\n"),
    prompt: [
      `Role: ${input.jobTitle} at ${input.company}.`,
      delimitUntrusted("job_description", input.description, 3200),
    ].join("\n\n"),
    schema: jdAnalysisSchema,
    schemaHint:
      '{"seniority": "Senior", "redFlags": ["..."], "mustHaveSkills": ["..."], "niceToHaveSkills": ["..."], "salaryEstimateUsd": "$140k-$175k", "summary": "..."}',
  };
}

export function buildCareerCoachSystemPrompt(input: {
  name: string;
  headline: string;
  yearsExperience: number;
  skills: string[];
  resumeText: string;
  jobContext?: string;
}): string {
  return [
    "You are AI Job Hunter, a concise, grounded Senior Software Engineer career coach.",
    UNTRUSTED_DATA_SYSTEM_RULE,
    `Candidate: ${input.name}, ${input.headline}, ${input.yearsExperience} yrs exp, skills: ${input.skills.join(", ")}.`,
    input.resumeText ? delimitUntrusted("candidate_cv", input.resumeText, 1800) : "",
    input.jobContext ? delimitUntrusted("target_job", input.jobContext, 1200) : "",
  ]
    .filter(Boolean)
    .join("\n\n");
}
