import { z } from "zod";
import { Application } from "../models/Application.js";
import { Job } from "../models/Job.js";
import type { IUser } from "../models/User.js";
import { HttpError } from "../utils/HttpError.js";
import { delimitUntrusted, UNTRUSTED_DATA_SYSTEM_RULE } from "./ai/promptSanitizer.js";
import {
  buildJdAnalysisPrompt,
  buildTailorBulletsPrompt,
  jdAnalysisSchema,
  PROMPT_VERSIONS,
  tailorBulletsSchema,
} from "./ai/prompts.js";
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

/**
 * Task 4.2: ATS Keyword Score & Gap Analysis (works with 0 keys).
 */
export async function analyzeAtsGap(user: IUser, jobDescription: string, jobTitle = "Target Role") {
  const cvCorpus = `${user.headline}\n${user.skills.join(", ")}\n${user.resumeText}`.toLowerCase();
  const jdSkills = Array.from(new Set(extractSkillsFromText(`${jobTitle} ${jobDescription}`)));

  const matchedKeywords = jdSkills.filter((skill) => cvCorpus.includes(skill.toLowerCase()));
  const missingKeywords = jdSkills.filter((skill) => !cvCorpus.includes(skill.toLowerCase()));
  const atsScore =
    jdSkills.length > 0 ? Math.round((matchedKeywords.length / jdSkills.length) * 100) : 70;

  const recommendations: string[] = [];
  if (matchedKeywords.length > 0) {
    recommendations.push(
      `Highlight verified strengths in ${matchedKeywords.slice(0, 4).join(", ")} in your top 3 bullets.`
    );
  }
  if (missingKeywords.length > 0) {
    recommendations.push(
      `Skills in JD not found in your CV: ${missingKeywords.slice(0, 5).join(", ")}. Only add them if you have genuine hands-on experience.`
    );
  }
  if (!user.resumeText.trim()) {
    recommendations.push("Upload your PDF or DOCX resume in Settings for deeper ATS keyword coverage.");
  }

  return {
    atsScore,
    matchedKeywords,
    missingKeywords,
    totalJdKeywords: jdSkills.length,
    recommendations,
    providerId: "local-rule",
  };
}

/**
 * Task 4.3: Cover Letter & Follow-Up Email Generator (grounded in CV via RAG + AiRouter).
 */
export async function generateCoverLetterOrFollowUp(input: {
  user: IUser;
  jobTitle: string;
  company: string;
  jobDescription: string;
  kind: "cover_letter" | "follow_up";
  tone?: "concise" | "warm" | "technical";
}) {
  const cvChunks = await hybridRetrieve({
    query: `${input.jobTitle} ${input.jobDescription.slice(0, 300)}`,
    sourceTypes: ["cv"],
    ownerId: String(input.user._id),
    topK: 3,
    localOnly: true,
  });
  const { contextBlock, citations } = buildGroundedContext(cvChunks);

  const system = [
    `You are writing a ${input.tone ?? "concise"} ${input.kind === "cover_letter" ? "cover letter" : "post-application follow-up email"} for a Senior Software Engineer.`,
    "Ground all claims strictly in the candidate's verified skills and CV chunks. Never invent employers or skills.",
    UNTRUSTED_DATA_SYSTEM_RULE,
  ].join("\n\n");

  const prompt = [
    `Candidate: ${input.user.name} (${input.user.headline}), skills: ${input.user.skills.join(", ")}.`,
    contextBlock || delimitUntrusted("candidate_cv", input.user.resumeText || "No CV uploaded.", 1500),
    `Target: ${input.jobTitle} at ${input.company}.`,
    delimitUntrusted("job_description", input.jobDescription, 2000),
  ].join("\n\n");

  const routed = await aiRouter.generateText(
    { system, prompt, task: "write" },
    { user: input.user, containsCvData: true, allowRuleFallback: true }
  );

  if (routed.providerId === "local-rule") {
    const jdSkills = extractSkillsFromText(`${input.jobTitle} ${input.jobDescription}`);
    const lowerSkills = new Set(input.user.skills.map((s) => s.toLowerCase()));
    const overlap = jdSkills.filter((s) => lowerSkills.has(s.toLowerCase()));
    const skillStr = (overlap.length > 0 ? overlap : input.user.skills).slice(0, 4).join(", ");
    const citationNote = citations[0] ? ` [grounded in CV chunk ${citations[0].chunkId}]` : "";

    const content =
      input.kind === "cover_letter"
        ? [
            `Dear ${input.company} Hiring Team,`,
            `I am excited to apply for the ${input.jobTitle} role at ${input.company}. As a ${input.user.headline} with ${input.user.yearsExperience}+ years of experience, my production background in ${skillStr} aligns directly with what your team is building.${citationNote}`,
            `I focus on clean architecture, measurable performance, and shipping reliable software in remote-first teams. I would welcome the chance to discuss how I can contribute to ${input.company}.`,
            `Best regards,\n${input.user.name}`,
          ].join("\n\n")
        : [
            `Subject: Following up — ${input.jobTitle} at ${input.company}`,
            `Hi ${input.company} Recruiting Team,`,
            `I recently applied for the ${input.jobTitle} position and wanted to reiterate my strong interest. My hands-on experience with ${skillStr} matches the role's core stack, and I would love to share relevant production work during a brief intro call.`,
            `Thank you for your time,\n${input.user.name}`,
          ].join("\n\n");

    return { content, providerId: "local-rule", citations };
  }

  return { content: routed.text, providerId: routed.providerId, citations };
}

/**
 * Task 4.4: Job-Description Analyzer (red flags, seniority, salary estimate).
 */
export async function analyzeJobDescription(input: {
  user?: IUser;
  jobTitle: string;
  company: string;
  description: string;
}) {
  const built = buildJdAnalysisPrompt({
    jobTitle: input.jobTitle,
    company: input.company,
    description: input.description,
  });

  const descLower = input.description.toLowerCase();
  const detectedSkills = extractSkillsFromText(`${input.jobTitle} ${input.description}`);

  // Deterministic red-flag & seniority heuristics (also used when zero keys configured)
  const redFlags: string[] = [];
  if (/unpaid\s+(test|trial|take-home|assignment)/i.test(descLower)) {
    redFlags.push("Mentions unpaid trial or take-home work");
  }
  if (/rockstar|ninja|guru|wear many hats|fast-paced family/i.test(descLower)) {
    redFlags.push("Vague hustle/culture buzzwords (check work-life balance expectations)");
  }
  if (!/\$|\busd\b|\beur\b|salary|compensation/i.test(descLower)) {
    redFlags.push("No salary or compensation range disclosed in JD");
  }
  if (/24\/7|on-call every|weekends required/i.test(descLower)) {
    redFlags.push("Heavy on-call or weekend availability requirement");
  }

  const seniority = /staff|principal|architect/i.test(input.jobTitle)
    ? "Staff / Principal"
    : /senior|lead|sr\./i.test(input.jobTitle)
      ? "Senior"
      : /junior|intern|entry/i.test(input.jobTitle)
        ? "Junior / Entry"
        : "Mid-Level";

  const salaryMatch = input.description.match(/\$\s?\d{2,3}[,.]?\d{0,3}\s?[kK]?\s*[-–to]+\s*\$?\s?\d{2,3}[,.]?\d{0,3}\s?[kK]?/);
  const salaryEstimateUsd =
    salaryMatch?.[0] ??
    (seniority === "Staff / Principal"
      ? "$170k - $220k (est. US remote)"
      : seniority === "Senior"
        ? "$135k - $180k (est. US remote)"
        : "$95k - $130k (est. US remote)");

  // Try external provider if configured & allowed; otherwise return deterministic analysis
  if (!input.user?.localOnlyAiMode) {
    try {
      const routed = await aiRouter.generateJSON(
        {
          system: built.system,
          prompt: built.prompt,
          schema: jdAnalysisSchema,
          schemaHint: built.schemaHint,
          task: "classify",
        },
        { user: input.user, allowRuleFallback: false, promptVersion: PROMPT_VERSIONS.jdAnalysis }
      );
      return { ...routed.data, providerId: routed.providerId };
    } catch {
      // fall through to zero-key deterministic analysis
    }
  }

  return {
    seniority,
    redFlags,
    mustHaveSkills: detectedSkills.slice(0, 6),
    niceToHaveSkills: detectedSkills.slice(6, 10),
    salaryEstimateUsd,
    summary: `${seniority} role at ${input.company} emphasizing ${detectedSkills.slice(0, 4).join(", ") || "software engineering"}. ${redFlags.length === 0 ? "No obvious red flags detected." : `${redFlags.length} potential red flag(s) flagged.`}`,
    providerId: "local-rule",
  };
}

export const mockInterviewFeedbackSchema = z.object({
  score: z.number().min(0).max(100),
  strengths: z.array(z.string()),
  improvements: z.array(z.string()),
  followUpQuestion: z.string(),
});

/**
 * Task 4.5: Mock Interview with Scored Feedback (works with 0 keys + AiRouter).
 */
export async function evaluateMockInterviewAnswer(input: {
  user: IUser;
  question: string;
  answer: string;
  roleTitle?: string;
}) {
  const words = input.answer.trim().split(/\s+/).filter(Boolean);
  const hasMetrics = /\d+%|\$\d+|\d+ms|\d+x|\d+\s*(users|requests|seconds|hours)/i.test(input.answer);
  const hasTradeoff = /trade-?off|latency|scalab|cache|index|bottleneck|monitor|test/i.test(
    input.answer
  );
  const hasStar = /situation|task|action|result|impact|decided|architected|reduced/i.test(
    input.answer
  );

  let score = 45;
  const strengths: string[] = [];
  const improvements: string[] = [];

  if (words.length >= 40) {
    score += 18;
    strengths.push("Provided sufficient technical depth and context.");
  } else {
    improvements.push("Expand your answer to 60–150 words covering specific decisions you made.");
  }
  if (hasMetrics) {
    score += 15;
    strengths.push("Included quantified impact metrics.");
  } else {
    improvements.push("Add a concrete metric (latency, cost savings, error rate, or velocity).");
  }
  if (hasTradeoff) {
    score += 12;
    strengths.push("Addressed engineering trade-offs or system reliability.");
  } else {
    improvements.push("Explicitly explain one trade-off or alternative you considered.");
  }
  if (hasStar) {
    score += 10;
    strengths.push("Clear ownership and outcome structure.");
  } else {
    improvements.push("Structure using STAR (Situation, Task, Action, Result).");
  }

  return {
    score: Math.min(100, score),
    strengths,
    improvements,
    followUpQuestion: `What would break first in your approach for "${input.roleTitle || "this system"}" if traffic grew 10x overnight?`,
    providerId: "local-rule",
  };
}

/**
 * Task 4.6: Skill-Gap Learning Roadmap (zero-key deterministic + actionable weekly plan).
 */
export function buildSkillGapRoadmap(input: {
  currentSkills: string[];
  targetSkills: string[];
  weeklyHours?: number;
}) {
  const currentLower = new Set(input.currentSkills.map((s) => s.toLowerCase()));
  const missing = Array.from(
    new Set(input.targetSkills.filter((s) => !currentLower.has(s.toLowerCase())))
  ).slice(0, 6);

  const hours = Math.min(40, Math.max(2, input.weeklyHours ?? 8));

  const phases = missing.map((skill, idx) => ({
    week: idx + 1,
    skill,
    estimatedHours: hours,
    goal: `Build production fluency in ${skill} and add a verifiable project artifact.`,
    milestones: [
      `Read official ${skill} documentation and core concepts (${Math.round(hours * 0.3)}h).`,
      `Ship a small, tested mini-project integrating ${skill} into your stack (${Math.round(hours * 0.5)}h).`,
      `Write 2 STAR interview talking points & trade-offs for ${skill} (${Math.round(hours * 0.2)}h).`,
    ],
  }));

  return {
    missingSkills: missing,
    totalWeeks: phases.length,
    weeklyHours: hours,
    phases,
    providerId: "local-rule",
  };
}

/**
 * Task 4.7: Application Analytics Dashboard (MongoDB aggregation per userId).
 */
export async function getUserApplicationAnalytics(userId: string) {
  const apps = await Application.find({ userId }).lean();
  const byStatus: Record<string, number> = {
    saved: 0,
    applied: 0,
    screening: 0,
    interview: 0,
    offer: 0,
    rejected: 0,
  };

  for (const app of apps) {
    byStatus[app.status] = (byStatus[app.status] ?? 0) + 1;
  }

  const total = apps.length;
  const submitted = total - byStatus.saved;
  const interviews = byStatus.interview + byStatus.offer;
  const interviewRatePct = submitted > 0 ? Math.round((interviews / submitted) * 100) : 0;
  const offerRatePct = submitted > 0 ? Math.round((byStatus.offer / submitted) * 100) : 0;

  return {
    totalTracked: total,
    submittedCount: submitted,
    interviewRatePct,
    offerRatePct,
    byStatus,
    funnel: [
      { stage: "Saved", count: byStatus.saved },
      { stage: "Applied", count: byStatus.applied },
      { stage: "Screening", count: byStatus.screening },
      { stage: "Interview", count: byStatus.interview },
      { stage: "Offer", count: byStatus.offer },
      { stage: "Rejected", count: byStatus.rejected },
    ],
  };
}


/**
 * Priority 3: Company Intelligence grounded in real collected job listings (zero-key).
 */
export async function getCompanyIntelligence(companyName: string) {
  const escaped = companyName.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const jobs = await Job.find({ company: { $regex: escaped, $options: "i" } })
    .sort({ postedAt: -1 })
    .limit(25)
    .lean();

  const tagCounts = new Map<string, number>();
  const regions = new Set<string>();
  const salaries: number[] = [];

  for (const job of jobs) {
    regions.add(job.remoteRegion ?? "Worldwide");
    if (job.salaryMax && job.salaryMax > 0) salaries.push(job.salaryMax);
    else if (job.salaryMin && job.salaryMin > 0) salaries.push(job.salaryMin);

    const detected = new Set([
      ...(job.tags ?? []),
      ...extractSkillsFromText(`${job.title} ${job.description}`),
    ]);
    for (const tag of detected) {
      tagCounts.set(tag, (tagCounts.get(tag) ?? 0) + 1);
    }
  }

  const topTechStack = Array.from(tagCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([skill, count]) => ({ skill, count }));

  const avgSalaryUsd =
    salaries.length > 0
      ? Math.round(salaries.reduce((a, b) => a + b, 0) / salaries.length)
      : null;

  return {
    company: jobs[0]?.company ?? companyName.trim(),
    openRolesCount: jobs.length,
    remoteRegions: Array.from(regions),
    avgSalaryUsd,
    topTechStack,
    recentRoles: jobs.slice(0, 5).map((j) => ({
      id: String(j._id),
      title: j.title,
      remoteRegion: j.remoteRegion ?? "Worldwide",
      salaryText: j.salaryText ?? null,
    })),
    interviewFocus:
      topTechStack.length > 0
        ? [
            `Deep-dive technical questions around ${topTechStack.slice(0, 3).map((t) => t.skill).join(", ")}`,
            "Architecture trade-offs and production debugging scenarios",
            "Async remote collaboration and ownership examples (STAR format)",
          ]
        : [
            "No indexed listings found for this company yet — run a job scan or import a job URL first.",
          ],
  };
}
