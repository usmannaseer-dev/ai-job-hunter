import type { Types } from "mongoose";
import { ZodError } from "zod";
import { AiCallLog, type AiCallStatus, type AiErrorClass } from "../../models/AiCallLog.js";
import { HttpError } from "../../utils/HttpError.js";

export function classifyAiError(err: unknown): AiErrorClass {
  if (err instanceof ZodError) return "validation";
  if (err instanceof HttpError) {
    if (err.statusCode === 429) return "rate_limit";
    if (err.statusCode === 401 || err.statusCode === 403) return "auth";
    if (err.statusCode >= 500) return "upstream_5xx";
    if (err.statusCode === 400) return "validation";
  }
  if (err instanceof Error) {
    const msg = err.message.toLowerCase();
    if (msg.includes("429") || msg.includes("rate limit")) return "rate_limit";
    if (msg.includes("timeout") || msg.includes("aborted")) return "timeout";
    if (msg.includes("401") || msg.includes("403") || msg.includes("api key")) return "auth";
    if (msg.includes("500") || msg.includes("502") || msg.includes("503")) return "upstream_5xx";
    if (msg.includes("json") || msg.includes("schema")) return "validation";
  }
  return "unknown";
}

export async function recordAiCallLog(input: {
  userId?: Types.ObjectId | string;
  providerId: string;
  modelId: string;
  task?: string;
  status: AiCallStatus;
  latencyMs: number;
  inputTokens?: number;
  outputTokens?: number;
  errorClass?: AiErrorClass;
}): Promise<void> {
  try {
    await AiCallLog.create({
      userId: input.userId,
      providerId: input.providerId,
      modelId: input.modelId,
      task: input.task ?? "default",
      status: input.status,
      latencyMs: Math.max(0, Math.round(input.latencyMs)),
      inputTokens: input.inputTokens,
      outputTokens: input.outputTokens,
      errorClass: input.errorClass,
    });
  } catch {
    // Fail-soft so observability never blocks AI requests
  }
}
