import { getModelId } from "../config/gemini.js";
import { ChatMessage, type IChatMessage } from "../models/ChatMessage.js";
import { Job } from "../models/Job.js";
import type { IUser } from "../models/User.js";
import { buildCareerCoachSystemPrompt } from "./ai/prompts.js";
import { aiRouter } from "./ai/router.js";
import { consumeAiQuotaAndResolveKey } from "./aiQuota.service.js";
import { buildGroundedContext } from "./rag/grounded.js";
import { hybridRetrieve } from "./rag/retrieval.js";

export type CareerChatStream = (input: {
  model: string;
  apiKeyOverride?: string;
  systemContext: string;
  history: Array<{ role: "user" | "assistant"; content: string }>;
  prompt: string;
}) => AsyncIterable<string>;

let customStreamOverride: CareerChatStream | null = null;

export function setCareerChatStream(stream: CareerChatStream): void {
  customStreamOverride = stream;
}

export function resetCareerChatStream(): void {
  customStreamOverride = null;
}

export async function listChatMessages(userId: string): Promise<IChatMessage[]> {
  return ChatMessage.find({ userId }).sort({ createdAt: 1 }).limit(100);
}

export async function clearChatMessages(userId: string): Promise<void> {
  await ChatMessage.deleteMany({ userId });
}

export async function streamCareerAdvice(input: {
  user: IUser;
  content: string;
  jobId?: string;
  onChunk: (text: string) => void;
}): Promise<{ userMessage: IChatMessage; assistantMessage: IChatMessage }> {
  const history = await ChatMessage.find({ userId: input.user._id })
    .sort({ createdAt: -1 })
    .limit(12)
    .lean();
  history.reverse();

  let jobContext = "";
  if (input.jobId) {
    const job = await Job.findById(input.jobId).lean();
    if (job) {
      jobContext = `Target job: ${job.title} at ${job.company} (${job.tags.join(", ")}).`;
    }
  }

  // Retrieve relevant CV + KB chunks via Stage 3R hybrid RAG (strictly ownerId isolated)
  const retrieved = await hybridRetrieve({
    query: input.content,
    sourceTypes: ["cv", "kb"],
    ownerId: String(input.user._id),
    topK: 4,
    localOnly: true,
  }).catch(() => []);
  const { contextBlock } = buildGroundedContext(retrieved);

  const systemContext = [
    buildCareerCoachSystemPrompt({
      name: input.user.name,
      headline: input.user.headline,
      yearsExperience: input.user.yearsExperience,
      skills: input.user.skills,
      resumeText: input.user.resumeText,
      jobContext,
    }),
    contextBlock ? `Retrieved CV & Career Guides:\n${contextBlock}` : "",
  ]
    .filter(Boolean)
    .join("\n\n");

  const userMessage = await ChatMessage.create({
    userId: input.user._id,
    jobId: input.jobId || undefined,
    role: "user",
    content: input.content,
  });

  let fullReply = "";
  if (customStreamOverride) {
    const model = getModelId("GEMINI_TEXT_MODEL");
    const apiKeyOverride = await consumeAiQuotaAndResolveKey(input.user);
    for await (const text of customStreamOverride({
      model,
      apiKeyOverride,
      systemContext,
      history: history.map((m) => ({ role: m.role, content: m.content })),
      prompt: input.content,
    })) {
      fullReply += text;
      input.onChunk(text);
    }
  } else {
    // Route through AiRouter (free-first + zero-key local-rule fallback + CV privacy consent gate)
    for await (const text of aiRouter.stream(
      {
        system: systemContext,
        history: history.map((m) => ({ role: m.role, content: m.content })),
        prompt: input.content,
        task: "coach",
      },
      {
        user: input.user,
        containsCvData: Boolean(input.user.resumeText),
        allowRuleFallback: true,
      }
    )) {
      fullReply += text;
      input.onChunk(text);
    }
  }

  const assistantMessage = await ChatMessage.create({
    userId: input.user._id,
    jobId: input.jobId || undefined,
    role: "assistant",
    content: fullReply,
  });

  return { userMessage, assistantMessage };
}
