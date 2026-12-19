import { HttpError } from "../../utils/HttpError.js";
import type { AiMessage, AiTextRequest } from "./types.js";

export interface OpenAiCompatRequest {
  baseUrl: string;
  apiKey: string;
  model: string;
  req: AiTextRequest;
  extraHeaders?: Record<string, string>;
  timeoutMs?: number;
}

function buildMessages(req: AiTextRequest): AiMessage[] {
  const messages: AiMessage[] = [];
  if (req.system) {
    messages.push({ role: "system", content: req.system });
  }
  if (req.history?.length) {
    messages.push(...req.history);
  }
  messages.push({ role: "user", content: req.prompt });
  return messages;
}

export async function callOpenAiCompatibleChat(input: OpenAiCompatRequest): Promise<{
  text: string;
  inputTokens?: number;
  outputTokens?: number;
}> {
  const res = await fetch(input.baseUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${input.apiKey}`,
      ...(input.extraHeaders ?? {}),
    },
    body: JSON.stringify({
      model: input.model,
      messages: buildMessages(input.req),
      temperature: input.req.temperature ?? 0.3,
      max_tokens: input.req.maxOutputTokens ?? 1200,
    }),
    signal: AbortSignal.timeout(input.timeoutMs ?? 20_000),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new HttpError(
      res.status >= 500 ? 502 : res.status,
      `AI provider HTTP ${res.status}: ${errText.slice(0, 180)}`
    );
  }

  const data = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
    usage?: { prompt_tokens?: number; completion_tokens?: number };
  };
  const text = data.choices?.[0]?.message?.content ?? "";
  return {
    text,
    inputTokens: data.usage?.prompt_tokens,
    outputTokens: data.usage?.completion_tokens,
  };
}

export async function* streamOpenAiCompatibleChat(
  input: OpenAiCompatRequest
): AsyncIterable<string> {
  const res = await fetch(input.baseUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${input.apiKey}`,
      ...(input.extraHeaders ?? {}),
    },
    body: JSON.stringify({
      model: input.model,
      messages: buildMessages(input.req),
      temperature: input.req.temperature ?? 0.3,
      max_tokens: input.req.maxOutputTokens ?? 1200,
      stream: true,
    }),
    signal: AbortSignal.timeout(input.timeoutMs ?? 25_000),
  });

  if (!res.ok || !res.body) {
    const errText = await res.text().catch(() => "");
    throw new HttpError(
      res.status >= 500 ? 502 : res.status,
      `AI stream provider HTTP ${res.status}: ${errText.slice(0, 180)}`
    );
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";

    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line.startsWith("data:")) continue;
      const payload = line.slice(5).trim();
      if (payload === "[DONE]") return;
      try {
        const parsed = JSON.parse(payload) as {
          choices?: Array<{ delta?: { content?: string } }>;
        };
        const delta = parsed.choices?.[0]?.delta?.content;
        if (delta) yield delta;
      } catch {
        // ignore partial keepalive frames
      }
    }
  }
}
