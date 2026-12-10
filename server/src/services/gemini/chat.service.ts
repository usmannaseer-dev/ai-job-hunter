import { getGeminiClient, getModelId } from "../../config/gemini.js";
import { OPERATION_COSTS } from "../../config/pricing.js";
import { Chat, type IChat } from "../../models/Chat.js";
import { Message, type GroundingSource, type IMessage } from "../../models/Message.js";
import { UsageLog } from "../../models/UsageLog.js";
import { HttpError } from "../../utils/HttpError.js";
import { consumeCredits } from "../credit.service.js";

export interface StreamChunkEvent {
  text?: string;
  groundingSources?: GroundingSource[];
  inputTokens?: number;
  outputTokens?: number;
}

export type ChatStreamGenerator = (params: {
  model: string;
  history: Array<{ role: "user" | "assistant"; content: string }>;
  prompt: string;
  useSearchGrounding: boolean;
}) => AsyncIterable<StreamChunkEvent>;

const defaultChatStreamGenerator: ChatStreamGenerator = async function* ({
  model,
  history,
  prompt,
  useSearchGrounding,
}) {
  const ai = getGeminiClient();
  const contents = [
    ...history.map((m) => ({
      role: m.role === "assistant" ? "model" : "user",
      parts: [{ text: m.content }],
    })),
    { role: "user", parts: [{ text: prompt }] },
  ];

  const stream = await ai.models.generateContentStream({
    model,
    contents,
    config: useSearchGrounding ? { tools: [{ googleSearch: {} }] } : undefined,
  });

  for await (const chunk of stream) {
    const candidate = chunk.candidates?.[0];
    const groundingChunks = candidate?.groundingMetadata?.groundingChunks ?? [];
    const sources: GroundingSource[] = groundingChunks
      .map((c) => c.web)
      .filter((w): w is { title?: string; uri?: string } => Boolean(w?.uri))
      .map((w) => ({
        title: w.title || w.uri || "Source",
        uri: w.uri as string,
      }));

    yield {
      text: chunk.text ?? "",
      groundingSources: sources.length > 0 ? sources : undefined,
      inputTokens: chunk.usageMetadata?.promptTokenCount,
      outputTokens: chunk.usageMetadata?.candidatesTokenCount,
    };
  }
};

let activeStreamGenerator: ChatStreamGenerator = defaultChatStreamGenerator;

export function setChatStreamGenerator(generator: ChatStreamGenerator): void {
  activeStreamGenerator = generator;
}

export function resetChatStreamGenerator(): void {
  activeStreamGenerator = defaultChatStreamGenerator;
}

export async function listChats(userId: string): Promise<IChat[]> {
  return Chat.find({ userId }).sort({ updatedAt: -1 });
}

export async function createChat(input: {
  userId: string;
  title?: string;
  useSearchGrounding?: boolean;
}): Promise<IChat> {
  return Chat.create({
    userId: input.userId,
    title: input.title || "New Chat",
    useSearchGrounding: input.useSearchGrounding ?? true,
  });
}

export async function getChatWithMessages(
  userId: string,
  chatId: string
): Promise<{ chat: IChat; messages: IMessage[] }> {
  const chat = await Chat.findOne({ _id: chatId, userId });
  if (!chat) {
    throw new HttpError(404, "Chat not found");
  }
  const messages = await Message.find({ chatId: chat._id }).sort({ createdAt: 1 });
  return { chat, messages };
}

export async function deleteChat(userId: string, chatId: string): Promise<void> {
  const chat = await Chat.findOneAndDelete({ _id: chatId, userId });
  if (!chat) {
    throw new HttpError(404, "Chat not found");
  }
  await Message.deleteMany({ chatId: chat._id });
}

export async function streamChatReply(input: {
  userId: string;
  chatId: string;
  content: string;
  useSearchGrounding?: boolean;
  onChunk: (text: string) => void;
  onGrounding: (sources: GroundingSource[]) => void;
}): Promise<{ userMessage: IMessage; assistantMessage: IMessage }> {
  const chat = await Chat.findOne({ _id: input.chatId, userId: input.userId });
  if (!chat) {
    throw new HttpError(404, "Chat not found");
  }

  const useSearch = input.useSearchGrounding ?? chat.useSearchGrounding;
  const model = getModelId("GEMINI_TEXT_MODEL");

  const priorMessages = await Message.find({ chatId: chat._id }).sort({ createdAt: 1 }).lean();
  const userMessage = await Message.create({
    chatId: chat._id,
    role: "user",
    content: input.content,
    groundingSources: [],
  });

  if (chat.title === "New Chat") {
    chat.title = input.content.slice(0, 50);
    await chat.save();
  }

  let fullText = "";
  const seenUris = new Set<string>();
  const collectedSources: GroundingSource[] = [];
  let inputTokens = 0;
  let outputTokens = 0;

  for await (const part of activeStreamGenerator({
    model,
    history: priorMessages.map((m) => ({ role: m.role, content: m.content })),
    prompt: input.content,
    useSearchGrounding: useSearch,
  })) {
    if (part.text) {
      fullText += part.text;
      input.onChunk(part.text);
    }
    if (part.groundingSources && part.groundingSources.length > 0) {
      const fresh: GroundingSource[] = [];
      for (const s of part.groundingSources) {
        if (!seenUris.has(s.uri)) {
          seenUris.add(s.uri);
          collectedSources.push(s);
          fresh.push(s);
        }
      }
      if (fresh.length > 0) {
        input.onGrounding(fresh);
      }
    }
    if (part.inputTokens) inputTokens = part.inputTokens;
    if (part.outputTokens) outputTokens = part.outputTokens;
  }

  const assistantMessage = await Message.create({
    chatId: chat._id,
    role: "assistant",
    content: fullText,
    groundingSources: collectedSources,
  });

  const cost = OPERATION_COSTS.chat;
  await consumeCredits({
    userId: input.userId,
    amount: cost.credits,
    reason: "usage:chat",
    referenceId: String(assistantMessage._id),
  });

  await UsageLog.create({
    userId: input.userId,
    feature: "chat",
    modelName: model,
    inputTokens,
    outputTokens,
    creditsUsed: cost.credits,
    estimatedCostUsd: cost.estimatedCostUsd,
    metadata: { chatId: String(chat._id), useSearchGrounding: useSearch },
  });

  return { userMessage, assistantMessage };
}
