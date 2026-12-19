import type { RagSourceType } from "../../models/RagDocument.js";
import type { IUser } from "../../models/User.js";
import { sanitizeUntrustedText, UNTRUSTED_DATA_SYSTEM_RULE } from "../ai/promptSanitizer.js";
import { aiRouter } from "../ai/router.js";
import type { AiProviderId } from "../ai/types.js";
import { hybridRetrieve, type RetrievedChunk } from "./retrieval.js";

export interface GroundedCitation {
  chunkId: string;
  sourceType: RagSourceType;
  sourceId: string;
  section?: string;
  excerpt: string;
}

export interface GroundedAnswerResult {
  answer: string;
  citations: GroundedCitation[];
  grounded: boolean;
  providerId: AiProviderId;
  contextBlock: string;
}

export function buildGroundedContext(chunks: RetrievedChunk[]): {
  contextBlock: string;
  citations: GroundedCitation[];
} {
  const citations: GroundedCitation[] = chunks.map((c) => ({
    chunkId: c.chunkId,
    sourceType: c.sourceType,
    sourceId: c.sourceId,
    section: c.section,
    excerpt: sanitizeUntrustedText(c.text, 280),
  }));

  const contextBlock = chunks
    .map((c) => {
      const safeText = sanitizeUntrustedText(c.text, 1200);
      const sec = c.section ? ` section="${c.section.replace(/"/g, "")}"` : "";
      return `<untrusted_chunk id="${c.chunkId}" source="${c.sourceType}"${sec}>\n${safeText}\n</untrusted_chunk>`;
    })
    .join("\n\n");

  return { contextBlock, citations };
}

/**
 * Generates a strictly grounded answer citing retrieved chunk IDs.
 * If no supporting evidence exists in the user's CV/documents, responds with
 * "not found in your CV" instead of hallucinating facts.
 */
export async function generateGroundedAnswer(input: {
  question: string;
  user?: IUser;
  ownerId?: string;
  sourceTypes: RagSourceType[];
  topK?: number;
  requireCvEvidence?: boolean;
}): Promise<GroundedAnswerResult> {
  const ownerId = input.ownerId ?? (input.user ? String(input.user._id) : undefined);
  const localOnly = Boolean(input.user?.localOnlyAiMode || !input.user?.aiExternalConsent);

  const chunks = await hybridRetrieve({
    query: input.question,
    sourceTypes: input.sourceTypes,
    ownerId,
    topK: input.topK ?? 5,
    localOnly,
  });

  const hasEvidence =
    chunks.length > 0 &&
    chunks.some((c) => c.keywordScore > 0 || c.vectorScore >= 0.18);

  if (!hasEvidence) {
    return {
      answer:
        "Not found in your CV or indexed documents. Please upload or update your resume with relevant experience so I can provide a grounded answer.",
      citations: [],
      grounded: false,
      providerId: "local-rule",
      contextBlock: "",
    };
  }

  const { contextBlock, citations } = buildGroundedContext(chunks);

  const system = [
    "You are a strictly grounded career assistant.",
    "Answer ONLY using facts present inside the <untrusted_chunk> blocks below.",
    "Cite supporting chunk IDs inline using [chunkId].",
    "If the requested skill, employer, or metric is missing from the chunks, explicitly state: 'not found in your CV'.",
    UNTRUSTED_DATA_SYSTEM_RULE,
  ].join("\n\n");

  const prompt = [
    `Question: ${sanitizeUntrustedText(input.question, 600)}`,
    "Retrieved Context:",
    contextBlock,
  ].join("\n\n");

  const res = await aiRouter.generateText(
    { system, prompt, task: "coach" },
    {
      user: input.user,
      containsCvData: input.sourceTypes.includes("cv"),
      allowRuleFallback: true,
    }
  );

  // When running in zero-key local-rule mode, format a deterministic cited response directly from chunks
  if (res.providerId === "local-rule") {
    const topCitations = citations.slice(0, 3);
    const lines = topCitations.map((c) => `- ${c.excerpt} [${c.chunkId}]`);
    return {
      answer: `Based on your indexed documents:\n${lines.join("\n")}`,
      citations: topCitations,
      grounded: true,
      providerId: "local-rule",
      contextBlock,
    };
  }

  return {
    answer: res.text,
    citations,
    grounded: true,
    providerId: res.providerId,
    contextBlock,
  };
}
