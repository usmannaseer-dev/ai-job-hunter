import { EventEmitter } from "node:events";
import type { Request, Response } from "express";
import { describe, expect, it } from "vitest";
import { streamIterableToSse } from "../src/services/ai/sseHelper.js";
import {
  estimateTokens,
  fitToTokenBudget,
  selectModelTier,
} from "../src/services/ai/tokenBudget.js";

describe("Task-Based Model Routing, Token Budgeting & SSE Helper (Task 2.7)", () => {
  it("selects fast tier for classify/extract/score and strong tier for write/coach", () => {
    expect(selectModelTier("classify")).toBe("fast");
    expect(selectModelTier("extract")).toBe("fast");
    expect(selectModelTier("score")).toBe("fast");
    expect(selectModelTier("write")).toBe("strong");
    expect(selectModelTier("coach")).toBe("strong");
    expect(selectModelTier(undefined)).toBe("strong");
  });

  it("trims oldest history turns first, then truncates oversized prompts to fit token budget", () => {
    expect(estimateTokens("12345678")).toBe(2);

    const longPrompt = "A".repeat(4000); // ~1000 tokens
    const history = [
      { role: "user" as const, content: "B".repeat(1200) },
      { role: "assistant" as const, content: "C".repeat(1200) },
    ];

    const fitted = fitToTokenBudget(
      { system: "System rule", prompt: longPrompt, history },
      1200,
      500
    );
    expect(fitted.wasTrimmed).toBe(true);
    expect(fitted.req.history).toHaveLength(0);
    expect(fitted.req.prompt).toContain("[trimmed to fit model context]");
    expect(fitted.estimatedInputTokens).toBeLessThanOrEqual(750);
  });

  it("streams chunks and done frame via SSE helper", async () => {
    const req = new EventEmitter() as unknown as Request;
    const chunks: string[] = [];
    const headers: Record<string, string> = {};
    const mockRes = {
      writableEnded: false,
      setHeader(k: string, v: string) {
        headers[k.toLowerCase()] = v;
      },
      write(chunk: string) {
        chunks.push(chunk);
      },
      end() {
        mockRes.writableEnded = true;
      },
    };
    const res = mockRes as unknown as Response;

    async function* gen() {
      yield "Hello ";
      yield "world";
    }

    const result = await streamIterableToSse(req, res, gen());
    expect(result.fullText).toBe("Hello world");
    expect(result.aborted).toBe(false);
    expect(headers["content-type"]).toContain("text/event-stream");
    expect(chunks.join("")).toContain('event: chunk\ndata: {"text":"Hello "}');
    expect(chunks.join("")).toContain("event: done");
  });
});
