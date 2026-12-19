import type { Request, Response } from "express";

export function initSseStream(res: Response): void {
  res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
  res.setHeader("Cache-Control", "no-cache, no-transform");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("X-Accel-Buffering", "no");
  if (typeof res.flushHeaders === "function") {
    res.flushHeaders();
  }
}

export function sendSseEvent(res: Response, event: string, data: unknown): void {
  if (res.writableEnded) return;
  res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
}

export async function streamIterableToSse(
  req: Request,
  res: Response,
  iterable: AsyncIterable<string>,
  options?: { onChunk?: (text: string) => void }
): Promise<{ fullText: string; aborted: boolean }> {
  initSseStream(res);
  let aborted = false;
  req.on("close", () => {
    aborted = true;
  });

  let fullText = "";
  try {
    for await (const chunk of iterable) {
      if (aborted) break;
      fullText += chunk;
      options?.onChunk?.(chunk);
      sendSseEvent(res, "chunk", { text: chunk });
    }
    if (!aborted) {
      sendSseEvent(res, "done", { length: fullText.length });
    }
  } catch (err) {
    if (!aborted) {
      sendSseEvent(res, "error", {
        error: err instanceof Error ? err.message : "Streaming error",
      });
    }
  } finally {
    if (!res.writableEnded) {
      res.end();
    }
  }

  return { fullText, aborted };
}
