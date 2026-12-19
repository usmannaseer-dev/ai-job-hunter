import { z } from "zod";
import { Job } from "../models/Job.js";
import type { IUser } from "../models/User.js";
import { HttpError } from "../utils/HttpError.js";
import { buildTailorBulletsPrompt, PROMPT_VERSIONS, tailorBulletsSchema } from "./ai/prompts.js";
import { aiRouter } from "./ai/router.js";
import { buildGroundedContext, type GroundedCitation } from "./rag/grounded.js";
import { hybridRetrieve } from "./rag/retrieval.js";
import { extractSkillsFromText } from "./resume.service.js";

export interface ResumeDiffItem {
  original: string;
  tailored: string;
  citationChunkId: string | null;
  keywordsAdded: string[];
}

export interface GroundedResumeDiffResult {
  jobTitle: string;
  company: string;
  providerId: string;
  diffs: ResumeDiffItem[];
  citations: GroundedCitation[];
  missingFromCv: string[];
}

function splitCandidateLines(text: string): string[] {
  return text
    .split(/\n+/)
    .map((line) => line.replace(/^[-•*]\s*/, "").trim())
    .filter((line) => line.length >= 20)
    .slice(0, 6);
}

/**
 * Task 4.1: Grounded Resume Tailoring with Diff View (uses Stage 3R RAG + AiRouter).
 * Works with zero AI keys via deterministic local fallback and never fabricates missing skills.
 */
export async function generateGroundedResumeDiff(
  user: IUser,
  jobId: string
): Promise<GroundedResumeDiffResult> {
  const job = await Job.findById(jobId);
  if (!job) throw new HttpError(404, "Job not found");

  const cvChunks = await hybridRetrieve({
    query: `${job.title} ${job.tags.join(" ")} ${job.description.slice(0, 400)}`,
    sourceTypes: ["cv"],
    ownerId: String(user._id),
    topK: 4,
    localOnly: true,
  });

  const { contextBlock, citations } = buildGroundedContext(cvChunks);
  const jobSkills = Array.from(
    new Set([...job.tags, ...extractSkillsFromText(`${job.title} ${job.description}`)])
  );
  const userSkillsLower = new Set(user.skills.map((s) => s.toLowerCase()));
  const missingFromCv = jobSkills.filter((s) => !userSkillsLower.has(s.toLowerCase())).slice(0, 8);

  const built = buildTailorBulletsPrompt({
    headline: user.headline,
    skills: user.skills,
    resumeText: contextBlock || user.resumeText || `Headline: ${user.headline}`,
    jobTitle: job.title,
    company: job.company,
    description: job.description,
  });

  const routed = await aiRouter.generateJSON(
    {
      system: built.system,
      prompt: built.prompt,
      schema: tailorBulletsSchema,
      schemaHint: built.schemaHint,
      task: "write",
      metadata: {
        ruleMode: "bullets",
        jobTitle: job.title,
        candidateSkills: user.skills,
        jobSkills,
      },
    },
    {
      user,
      containsCvData: true,
      allowRuleFallback: true,
      promptVersion: PROMPT_VERSIONS.tailorBullets,
    }
  );

  const originalLines =
    cvChunks.length > 0
      ? cvChunks.flatMap((c) =>
          splitCandidateLines(c.text).map((line) => ({ line, chunkId: c.chunkId }))
        )
      : splitCandidateLines(user.resumeText).map((line) => ({ line, chunkId: null }));

  const keywordsUsed = routed.data.keywordsUsed ?? [];
  const diffs: ResumeDiffItem[] = routed.data.bullets.map((tailored, idx) => {
    const sourceLine = originalLines[idx];
    const matchedKeywords = keywordsUsed.filter((kw) =>
      tailored.toLowerCase().includes(kw.toLowerCase())
    );
    return {
      original:
        sourceLine?.line ??
        `Profile summary: ${user.headline} (${user.skills.slice(0, 4).join(", ")})`,
      tailored,
      citationChunkId: sourceLine?.chunkId ?? citations[0]?.chunkId ?? null,
      keywordsAdded: matchedKeywords.length > 0 ? matchedKeywords : keywordsUsed.slice(0, 3),
    };
  });

  return {
    jobTitle: job.title,
    company: job.company,
    providerId: routed.providerId,
    diffs,
    citations,
    missingFromCv,
  };
}

export const atsGapSchema = z.object({
  atsScore: z.number().min(0).max(100),
  matchedKeywords: z.array(z.string()),
  missingKeywords: z.array(z.string()),
  recommendations: z.array(z.string()),
});
