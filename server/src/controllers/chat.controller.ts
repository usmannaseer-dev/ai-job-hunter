import type { Request, Response } from "express";
import {
  clearChatMessages,
  listChatMessages,
  streamCareerAdvice,
} from "../services/chat.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { HttpError } from "../utils/HttpError.js";

function writeSse(res: Response, event: string, data: unknown): void {
  res.write(`event: ${event}\n`);
  res.write(`data: ${JSON.stringify(data)}\n\n`);
}

export const getMessages = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw new HttpError(401, "Authentication required");
  const messages = await listChatMessages(String(req.user._id));
  res.json({
    messages: messages.map((m) => ({
      id: String(m._id),
      role: m.role,
      content: m.content,
      jobId: m.jobId ? String(m.jobId) : null,
      createdAt: m.createdAt,
    })),
  });
});

export const clearMessages = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw new HttpError(401, "Authentication required");
  await clearChatMessages(String(req.user._id));
  res.json({ ok: true });
});

export const streamMessage = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw new HttpError(401, "Authentication required");

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders();

  try {
    const { userMessage, assistantMessage } = await streamCareerAdvice({
      user: req.user,
      content: req.body.content,
      jobId: req.body.jobId,
      onChunk: (text) => writeSse(res, "chunk", { text }),
    });
    writeSse(res, "done", {
      userMessage: { id: String(userMessage._id), role: userMessage.role, content: userMessage.content },
      assistantMessage: {
        id: String(assistantMessage._id),
        role: assistantMessage.role,
        content: assistantMessage.content,
      },
    });
  } catch (err) {
    writeSse(res, "error", { error: err instanceof Error ? err.message : "Chat stream failed" });
  } finally {
    res.end();
  }
});
