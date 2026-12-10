import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Globe, Plus, Send, Trash2 } from "lucide-react";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { API_BASE_URL, api } from "@/lib/api";
import { readSseStream } from "@/lib/sse";

interface GroundingSource {
  title: string;
  uri: string;
}

interface ChatSummary {
  id: string;
  title: string;
  useSearchGrounding: boolean;
}

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  groundingSources: GroundingSource[];
}

export function ChatPage() {
  const queryClient = useQueryClient();
  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const [prompt, setPrompt] = useState("");
  const [useSearch, setUseSearch] = useState(true);
  const [streamingText, setStreamingText] = useState("");
  const [streamingSources, setStreamingSources] = useState<GroundingSource[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamError, setStreamError] = useState<string | null>(null);

  const chatsQuery = useQuery({
    queryKey: ["chats"],
    queryFn: async () => (await api.get<{ chats: ChatSummary[] }>("/chats")).data.chats,
  });

  const activeId = activeChatId ?? chatsQuery.data?.[0]?.id ?? null;

  const messagesQuery = useQuery({
    queryKey: ["chats", activeId],
    enabled: Boolean(activeId),
    queryFn: async () =>
      (await api.get<{ chat: ChatSummary; messages: ChatMessage[] }>(`/chats/${activeId}`)).data
        .messages,
  });

  const createMutation = useMutation({
    mutationFn: async () =>
      (await api.post<{ chat: ChatSummary }>("/chats", { useSearchGrounding: useSearch })).data.chat,
    onSuccess: (chat) => {
      setActiveChatId(chat.id);
      queryClient.invalidateQueries({ queryKey: ["chats"] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/chats/${id}`),
    onSuccess: (_, id) => {
      if (activeChatId === id) setActiveChatId(null);
      queryClient.invalidateQueries({ queryKey: ["chats"] });
    },
  });

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim() || isStreaming) return;
    setStreamError(null);

    let targetId = activeId;
    if (!targetId) {
      const created = await createMutation.mutateAsync();
      targetId = created.id;
    }

    const content = prompt.trim();
    setPrompt("");
    setIsStreaming(true);
    setStreamingText("");
    setStreamingSources([]);

    try {
      const res = await fetch(`${API_BASE_URL}/chats/${targetId}/messages`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content, useSearchGrounding: useSearch }),
      });

      await readSseStream(res, (evt) => {
        const payload = evt.data as Record<string, unknown>;
        if (evt.event === "chunk" && typeof payload.text === "string") {
          setStreamingText((prev) => prev + payload.text);
        } else if (evt.event === "grounding" && Array.isArray(payload.sources)) {
          setStreamingSources((prev) => [...prev, ...(payload.sources as GroundingSource[])]);
        } else if (evt.event === "error" && typeof payload.error === "string") {
          setStreamError(payload.error);
        }
      });

      await queryClient.invalidateQueries({ queryKey: ["chats"] });
      await queryClient.invalidateQueries({ queryKey: ["chats", targetId] });
      await queryClient.invalidateQueries({ queryKey: ["billing", "credits"] });
    } catch (err) {
      setStreamError(err instanceof Error ? err.message : "Failed to stream reply");
    } finally {
      setIsStreaming(false);
      setStreamingText("");
      setStreamingSources([]);
    }
  };

  return (
    <div className="grid h-[calc(100vh-3rem)] gap-4 md:grid-cols-[260px_1fr]">
      <Card className="flex flex-col p-3">
        <Button onClick={() => createMutation.mutate()} className="mb-3 w-full" size="sm">
          <Plus className="h-4 w-4" />
          New Chat
        </Button>
        <div className="flex-1 space-y-1 overflow-y-auto">
          {(chatsQuery.data ?? []).map((chat) => (
            <div
              key={chat.id}
              className={`flex items-center justify-between rounded-lg px-2.5 py-2 text-sm cursor-pointer ${
                chat.id === activeId
                  ? "bg-indigo-600/20 text-indigo-200"
                  : "text-slate-400 hover:bg-slate-800"
              }`}
              onClick={() => setActiveChatId(chat.id)}
            >
              <span className="truncate">{chat.title}</span>
              <button
                type="button"
                aria-label={`Delete ${chat.title}`}
                onClick={(e) => {
                  e.stopPropagation();
                  deleteMutation.mutate(chat.id);
                }}
                className="text-slate-500 hover:text-rose-400"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      </Card>

      <Card className="flex flex-col p-4">
        <div className="mb-3 flex items-center justify-between border-b border-slate-800 pb-3">
          <h1 className="text-lg font-semibold">AI Chat Assistant</h1>
          <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={useSearch}
              onChange={(e) => setUseSearch(e.target.checked)}
              className="accent-indigo-500"
            />
            <Globe className="h-3.5 w-3.5 text-indigo-400" />
            Google Search Grounding
          </label>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto pr-2">
          {(messagesQuery.data ?? []).map((msg) => (
            <div
              key={msg.id}
              className={`rounded-xl p-3 text-sm ${
                msg.role === "user"
                  ? "ml-auto max-w-[80%] bg-indigo-600/20 text-slate-100"
                  : "mr-auto max-w-[85%] bg-slate-800/80 text-slate-200"
              }`}
            >
              <p className="whitespace-pre-wrap">{msg.content}</p>
              {msg.groundingSources.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {msg.groundingSources.map((src) => (
                    <a
                      key={src.uri}
                      href={src.uri}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-block"
                    >
                      <Badge variant="secondary" className="hover:border-indigo-400">
                        {src.title}
                      </Badge>
                    </a>
                  ))}
                </div>
              )}
            </div>
          ))}

          {isStreaming && (
            <div className="mr-auto max-w-[85%] rounded-xl bg-slate-800/80 p-3 text-sm text-slate-200">
              <p className="whitespace-pre-wrap">{streamingText || "Thinking..."}</p>
              {streamingSources.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {streamingSources.map((s) => (
                    <Badge key={s.uri} variant="secondary">
                      {s.title}
                    </Badge>
                  ))}
                </div>
              )}
            </div>
          )}

          {streamError && <p className="text-xs text-rose-400">{streamError}</p>}
        </div>

        <form onSubmit={handleSend} className="mt-4 flex gap-2">
          <Input
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Ask Gemini anything..."
            disabled={isStreaming}
          />
          <Button type="submit" disabled={isStreaming || !prompt.trim()}>
            <Send className="h-4 w-4" />
            Send
          </Button>
        </form>
      </Card>
    </div>
  );
}
