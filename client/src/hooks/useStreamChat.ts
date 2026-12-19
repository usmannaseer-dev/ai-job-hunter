"use client";

import { useCallback, useEffect, useState } from "react";
import { API_URL, apiFetch, readCsrfCookie } from "@/lib/api";
import type { ChatMessageDTO } from "@/types";

export function useStreamChat() {
  const [messages, setMessages] = useState<ChatMessageDTO[]>([]);
  const [streamingText, setStreamingText] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadHistory = useCallback(async () => {
    try {
      const data = await apiFetch<{ messages: ChatMessageDTO[] }>("/chat/messages");
      setMessages(data.messages);
    } catch {
      // ignore initial auth error
    }
  }, []);

  useEffect(() => {
    void loadHistory();
  }, [loadHistory]);

  const sendMessage = async (content: string, jobId?: string) => {
    if (!content.trim() || isStreaming) return;
    setError(null);
    setIsStreaming(true);
    setStreamingText("");

    try {
      const csrfToken = readCsrfCookie();
      const res = await fetch(`${API_URL}/chat/stream`, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          ...(csrfToken ? { "X-CSRF-Token": csrfToken } : {}),
        },
        body: JSON.stringify({ content: content.trim(), jobId }),
      });

      if (!res.ok) throw new Error(`Chat stream failed (${res.status})`);
      const reader = res.body?.getReader();
      if (!reader) return;

      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const blocks = buffer.split("\n\n");
        buffer = blocks.pop() ?? "";

        for (const block of blocks) {
          let evtName = "message";
          let dataStr = "";
          for (const line of block.split("\n")) {
            if (line.startsWith("event:")) evtName = line.slice(6).trim();
            if (line.startsWith("data:")) dataStr += line.slice(5).trim();
          }
          if (!dataStr) continue;
          const payload = JSON.parse(dataStr) as Record<string, unknown>;
          if (evtName === "chunk" && typeof payload.text === "string") {
            setStreamingText((prev) => prev + payload.text);
          } else if (evtName === "error" && typeof payload.error === "string") {
            setError(payload.error);
          }
        }
      }

      await loadHistory();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to stream career advice");
    } finally {
      setIsStreaming(false);
      setStreamingText("");
    }
  };

  const clearHistory = async () => {
    await apiFetch("/chat/messages", { method: "DELETE" });
    setMessages([]);
  };

  return { messages, streamingText, isStreaming, error, sendMessage, clearHistory };
}
