import type { IChat } from "../models/Chat.js";
import type { IMessage } from "../models/Message.js";

export function toChatView(chat: IChat) {
  return {
    id: String(chat._id),
    userId: String(chat.userId),
    title: chat.title,
    useSearchGrounding: chat.useSearchGrounding,
    createdAt: chat.createdAt,
    updatedAt: chat.updatedAt,
  };
}

export function toMessageView(msg: IMessage) {
  return {
    id: String(msg._id),
    chatId: String(msg.chatId),
    role: msg.role,
    content: msg.content,
    groundingSources: msg.groundingSources,
    createdAt: msg.createdAt,
  };
}
