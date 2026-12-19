import type { ZodSchema } from "zod";

export type AiProviderId =
  | "gemini"
  | "groq"
  | "openrouter"
  | "cloudflare"
  | "huggingface"
  | "local-rule"
  | "openai"
  | "anthropic";

export type AiTaskType = "classify" | "extract" | "score" | "write" | "coach" | "embed";

export interface ProviderCapabilities {
  maxInputTokens: number;
  supportsJSON: boolean;
  supportsStreaming: boolean;
  supportsEmbeddings: boolean;
  costTier: "free" | "paid";
}

export interface AiMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface AiTextRequest {
  system?: string;
  prompt: string;
  history?: AiMessage[];
  temperature?: number;
  maxOutputTokens?: number;
  task?: AiTaskType;
  metadata?: Record<string, unknown>;
}

export interface AiJsonRequest<T> extends AiTextRequest {
  schema: ZodSchema<T>;
  schemaHint?: string;
}

export interface ProviderCallConfig {
  apiKey?: string;
  model?: string;
  accountId?: string;
  timeoutMs?: number;
}

export interface AiTextResponse {
  text: string;
  providerId: AiProviderId;
  model: string;
  inputTokens?: number;
  outputTokens?: number;
  latencyMs: number;
}

export interface AiJsonResponse<T> {
  data: T;
  rawText: string;
  providerId: AiProviderId;
  model: string;
  inputTokens?: number;
  outputTokens?: number;
  latencyMs: number;
}

export interface AiEmbedResponse {
  vectors: number[][];
  providerId: AiProviderId;
  model: string;
  dimension: number;
  latencyMs: number;
}

export interface AiProviderAdapter {
  readonly id: AiProviderId;
  readonly name: string;
  readonly docsUrl: string;
  readonly defaultFastModel: string;
  readonly defaultStrongModel: string;
  readonly defaultEmbedModel?: string;
  readonly capabilities: ProviderCapabilities;
  isConfigured(config?: ProviderCallConfig): boolean;
  generateText(req: AiTextRequest, config?: ProviderCallConfig): Promise<AiTextResponse>;
  generateJSON<T>(req: AiJsonRequest<T>, config?: ProviderCallConfig): Promise<AiJsonResponse<T>>;
  stream(req: AiTextRequest, config?: ProviderCallConfig): AsyncIterable<string>;
  embed?(texts: string[], config?: ProviderCallConfig): Promise<AiEmbedResponse>;
}

export function extractJsonFromText(raw: string): string {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced?.[1]) return fenced[1].trim();

  const firstBrace = trimmed.indexOf("{");
  const lastBrace = trimmed.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    return trimmed.slice(firstBrace, lastBrace + 1);
  }

  const firstBracket = trimmed.indexOf("[");
  const lastBracket = trimmed.lastIndexOf("]");
  if (firstBracket !== -1 && lastBracket > firstBracket) {
    return trimmed.slice(firstBracket, lastBracket + 1);
  }
  return trimmed;
}

export async function generateValidatedJson<T>(
  adapter: AiProviderAdapter,
  req: AiJsonRequest<T>,
  config?: ProviderCallConfig
): Promise<AiJsonResponse<T>> {
  const started = Date.now();
  const jsonPrompt = req.schemaHint
    ? `${req.prompt}\n\nReturn ONLY valid JSON matching this shape: ${req.schemaHint}`
    : `${req.prompt}\n\nReturn ONLY valid JSON with no markdown commentary.`;

  const first = await adapter.generateText({ ...req, prompt: jsonPrompt }, config);
  try {
    const parsed = JSON.parse(extractJsonFromText(first.text)) as unknown;
    const data = req.schema.parse(parsed);
    return {
      data,
      rawText: first.text,
      providerId: adapter.id,
      model: first.model,
      inputTokens: first.inputTokens,
      outputTokens: first.outputTokens,
      latencyMs: Date.now() - started,
    };
  } catch (firstErr) {
    // One repair retry per docs/AI_ARCHITECTURE.md
    const repairPrompt = [
      "Your previous output was not valid JSON matching the required schema.",
      `Validation error: ${firstErr instanceof Error ? firstErr.message : "Invalid JSON"}`,
      `Previous output:\n${first.text.slice(0, 1500)}`,
      req.schemaHint
        ? `Return ONLY corrected valid JSON matching: ${req.schemaHint}`
        : "Return ONLY corrected valid JSON.",
    ].join("\n\n");

    const second = await adapter.generateText({ ...req, prompt: repairPrompt }, config);
    const parsed = JSON.parse(extractJsonFromText(second.text)) as unknown;
    const data = req.schema.parse(parsed);
    return {
      data,
      rawText: second.text,
      providerId: adapter.id,
      model: second.model,
      inputTokens: (first.inputTokens ?? 0) + (second.inputTokens ?? 0),
      outputTokens: (first.outputTokens ?? 0) + (second.outputTokens ?? 0),
      latencyMs: Date.now() - started,
    };
  }
}
