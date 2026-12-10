import type { Request, Response } from "express";
import {
  createChat,
  deleteChat,
  getChatWithMessages,
  listChats,
  streamChatReply,
} from "../services/gemini/chat.service.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { HttpError } from "../utils/HttpError.js";
import { getParamString } from "../utils/params.js";
import { toChatView, toMessageView } from "../views/chat.view.js";

function writeSseEvent(res: Response, event: string, data: unknown): void {
  res.write(`event: ${event}\n`);
  res.write(`data: ${JSON.stringify(data)}\n\n`);
}

export const list = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw new HttpError(401, "Authentication required");
  const chats = await listChats(String(req.user._id));
  res.json({ chats: chats.map(toChatView) });
});

export const create = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw new HttpError(401, "Authentication required");
  const chat = await createChat({
    userId: String(req.user._id),
    title: req.body.title,
    useSearchGrounding: req.body.useSearchGrounding,
  });
  res.status(201).json({ chat: toChatView(chat) });
});

export const getOne = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw new HttpError(401, "Authentication required");
  const { chat, messages } = await getChatWithMessages(
    String(req.user._id),
    getParamString(req)
  );
  res.json({
    chat: toChatView(chat),
    messages: messages.map(toMessageView),
  });
});

export const remove = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw new HttpError(401, "Authentication required");
  await deleteChat(String(req.user._id), getParamString(req));
  res.json({ ok: true });
});

export const sendMessage = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw new HttpError(401, "Authentication required");

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders();

  try {
    const { userMessage, assistantMessage } = await streamChatReply({
      userId: String(req.user._id),
      chatId: getParamString(req),
      content: req.body.content,
      useSearchGrounding: req.body.useSearchGrounding,
      onChunk: (text) => writeSseEvent(res, "chunk", { text }),
      onGrounding: (sources) => writeSseEvent(res, "grounding", { sources }),
    });

    writeSseEvent(res, "done", {
      userMessage: toMessageView(userMessage),
      assistantMessage: toMessageView(assistantMessage),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Streaming error";
    writeSseEvent(res, "error", { error: message });
  } finally {
    res.end();
  }
});
