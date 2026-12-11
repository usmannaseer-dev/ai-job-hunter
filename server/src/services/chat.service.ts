import { getGeminiClient, getModelId } from "../config/gemini.js";
import { ChatMessage, type IChatMessage } from "../models/ChatMessage.js";
import { Job } from "../models/Job.js";
import type { IUser } from "../models/User.js";
import { consumeAiQuotaAndResolveKey } from "./aiQuota.service.js";

export type CareerChatStream = (input: {
  model: string;
  apiKeyOverride?: string;
  systemContext: string;
  history: Array<{ role: "user" | "assistant"; content: string }>;
  prompt: string;
}) => AsyncIterable<string>;

const defaultCareerChatStream: CareerChatStream = async function* ({
  model,
  apiKeyOverride,
  systemContext,
  history,
  prompt,
}) {
  const ai = getGeminiClient(apiKeyOverride);
  const contents = [
    { role: "user", parts: [{ text: systemContext }] },
    ...history.map((m) => ({
      role: m.role === "assistant" ? "model" : "user",
      parts: [{ text: m.content }],
    })),
    { role: "user", parts: [{ text: prompt }] },
  ];

  const stream = await ai.models.generateContentStream({ model, contents });
  for await (const chunk of stream) {
    if (chunk.text) yield chunk.text;
  }
};

let activeStream: CareerChatStream = defaultCareerChatStream;

export function setCareerChatStream(stream: CareerChatStream): void {
  activeStream = stream;
}

export function resetCareerChatStream(): void {
  activeStream = defaultCareerChatStream;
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
  const model = getModelId("GEMINI_TEXT_MODEL");
  const apiKeyOverride = await consumeAiQuotaAndResolveKey(input.user);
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

  const systemContext = [
    "You are AI Job Hunter, a concise Senior Software Engineer career coach.",
    `Candidate: ${input.user.name}, ${input.user.headline}, ${input.user.yearsExperience} yrs exp, skills: ${input.user.skills.join(", ")}.`,
    input.user.resumeText ? `Resume summary: ${input.user.resumeText.slice(0, 1200)}` : "",
    jobContext,
  ]
    .filter(Boolean)
    .join("\n");

  const userMessage = await ChatMessage.create({
    userId: input.user._id,
    jobId: input.jobId || undefined,
    role: "user",
    content: input.content,
  });

  let fullReply = "";
  for await (const text of activeStream({
    model,
    apiKeyOverride,
    systemContext,
    history: history.map((m) => ({ role: m.role, content: m.content })),
    prompt: input.content,
  })) {
    fullReply += text;
    input.onChunk(text);
  }

  const assistantMessage = await ChatMessage.create({
    userId: input.user._id,
    jobId: input.jobId || undefined,
    role: "assistant",
    content: fullReply,
  });

  return { userMessage, assistantMessage };
}
