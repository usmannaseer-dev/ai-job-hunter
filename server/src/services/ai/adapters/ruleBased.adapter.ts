import crypto from "node:crypto";
import { extractSkillsFromText } from "../../resume.service.js";
import type {
  AiEmbedResponse,
  AiJsonRequest,
  AiJsonResponse,
  AiProviderAdapter,
  AiTextRequest,
  AiTextResponse,
} from "../types.js";

const HASH_EMBED_DIM = 128;

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9+#.\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 2);
}

function hashEmbed(text: string): number[] {
  const vec = new Array<number>(HASH_EMBED_DIM).fill(0);
  const tokens = tokenize(text);
  for (const token of tokens) {
    const digest = crypto.createHash("sha256").update(token).digest();
    const idx = digest.readUInt16BE(0) % HASH_EMBED_DIM;
    const sign = (digest[2] & 1) === 0 ? 1 : -1;
    vec[idx] += sign;
  }
  const norm = Math.sqrt(vec.reduce((acc, v) => acc + v * v, 0)) || 1;
  return vec.map((v) => Number((v / norm).toFixed(6)));
}

function buildRuleBasedJson(req: AiTextRequest): Record<string, unknown> {
  const meta = req.metadata ?? {};
  const candidateSkills = Array.isArray(meta.candidateSkills)
    ? (meta.candidateSkills as string[])
    : extractSkillsFromText(req.prompt);
  const jobSkills = Array.isArray(meta.jobSkills)
    ? (meta.jobSkills as string[])
    : extractSkillsFromText(req.prompt);

  const lowerCandidate = new Set(candidateSkills.map((s) => s.toLowerCase()));
  const matchedSkills = jobSkills.filter((s) => lowerCandidate.has(s.toLowerCase()));
  const missingSkills = jobSkills.filter((s) => !lowerCandidate.has(s.toLowerCase()));

  const ratio = jobSkills.length > 0 ? matchedSkills.length / jobSkills.length : 0.65;
  const score = Math.min(96, Math.max(25, Math.round(35 + ratio * 60)));

  const mode = typeof meta.ruleMode === "string" ? meta.ruleMode : "match";

  if (mode === "bullets") {
    const topMatched = (matchedSkills.length > 0 ? matchedSkills : candidateSkills).slice(0, 4);
    const roleTitle = typeof meta.jobTitle === "string" ? meta.jobTitle : "target engineering role";
    return {
      bullets: [
        `Delivered production features using ${topMatched.slice(0, 2).join(" & ") || "TypeScript & Node.js"} aligned to ${roleTitle} requirements.`,
        `Improved API reliability and frontend maintainability through strict TypeScript, automated testing, and modular architecture.`,
        `Collaborated across product and engineering to ship measurable performance and developer-experience gains without scope bloat.`,
      ],
      keywordsUsed: topMatched,
    };
  }

  if (mode === "interview") {
    const topics = (jobSkills.length > 0 ? jobSkills : ["TypeScript", "System Design", "Node.js"]).slice(0, 5);
    return {
      summary:
        "Local rule-based prep brief (zero AI keys required): focus on core architecture trade-offs, testing rigor, and matching stack depth.",
      technicalTopics: topics,
      systemDesignPrompts: [
        `Design a resilient, cost-efficient backend pipeline using ${topics.slice(0, 2).join(" and ")}.`,
        "Walk through caching, rate limiting, and failure recovery under free-tier infrastructure limits.",
      ],
      behavioralQuestions: [
        "Tell me about a high-impact technical trade-off you made under tight constraints.",
        "Describe a production bug you diagnosed end-to-end and how you prevented recurrence.",
      ],
    };
  }

  return {
    score,
    matchedSkills,
    missingSkills: missingSkills.slice(0, 6),
    summary:
      matchedSkills.length > 0
        ? `Rule-based match (${score}/100): matched ${matchedSkills.length} key skills (${matchedSkills.slice(0, 4).join(", ")}).`
        : `Rule-based baseline score (${score}/100) computed locally with zero external AI calls.`,
    tailoredPitch:
      matchedSkills.length > 0
        ? `Highlight your hands-on experience with ${matchedSkills.slice(0, 3).join(", ")} and address ${missingSkills.slice(0, 2).join(", ") || "system scalability"} directly.`
        : "Emphasize your core full-stack delivery record, testing discipline, and remote collaboration.",
  };
}

/**
 * Always-available zero-key deterministic NLP fallback adapter.
 * Ensures every core feature works even when zero external AI keys are configured.
 */
export class RuleBasedLocalAdapter implements AiProviderAdapter {
  readonly id = "local-rule" as const;
  readonly name = "Local Rule-Based NLP (Zero Keys / Free Forever)";
  readonly docsUrl = "https://github.com/usmannaseer-dev/ai-job-hunter";
  readonly defaultFastModel = "rule-based-v1";
  readonly defaultStrongModel = "rule-based-v1";
  readonly defaultEmbedModel = "local-hash-128d-v1";
  readonly capabilities = {
    maxInputTokens: 64_000,
    supportsJSON: true,
    supportsStreaming: true,
    supportsEmbeddings: true,
    costTier: "free" as const,
  };

  isConfigured(): boolean {
    return true;
  }

  async generateText(req: AiTextRequest): Promise<AiTextResponse> {
    const started = Date.now();
    const detected = extractSkillsFromText(`${req.system ?? ""}\n${req.prompt}`);
    const skillLine =
      detected.length > 0
        ? `Detected stack keywords: ${detected.slice(0, 6).join(", ")}.`
        : "Tip: upload your resume or add skills in Profile & Settings for sharper local matching.";

    const text = [
      "[Local Zero-Key Mode] No external AI provider is active right now, so here is a deterministic career guide based on your profile:",
      skillLine,
      "1. Lead your resume summary with 2–3 quantified production outcomes matching the role's primary stack.",
      "2. Mirror exact technical terminology from the job description where you have real experience (never fabricate skills).",
      "3. Add a free Gemini, Groq, or OpenRouter key in Settings whenever you want full LLM-generated coaching.",
    ].join("\n\n");

    return {
      text,
      providerId: this.id,
      model: this.defaultStrongModel,
      latencyMs: Date.now() - started,
    };
  }

  async generateJSON<T>(req: AiJsonRequest<T>): Promise<AiJsonResponse<T>> {
    const started = Date.now();
    const candidate = buildRuleBasedJson(req);
    const data = req.schema.parse(candidate);
    const rawText = JSON.stringify(data);
    return {
      data,
      rawText,
      providerId: this.id,
      model: this.defaultFastModel,
      latencyMs: Date.now() - started,
    };
  }

  async *stream(req: AiTextRequest): AsyncIterable<string> {
    const res = await this.generateText(req);
    const parts = res.text.split(/(\s+)/);
    for (let i = 0; i < parts.length; i += 8) {
      const chunk = parts.slice(i, i + 8).join("");
      if (chunk) yield chunk;
    }
  }

  async embed(texts: string[]): Promise<AiEmbedResponse> {
    const started = Date.now();
    const vectors = texts.map(hashEmbed);
    return {
      vectors,
      providerId: this.id,
      model: this.defaultEmbedModel,
      dimension: HASH_EMBED_DIM,
      latencyMs: Date.now() - started,
    };
  }
}
