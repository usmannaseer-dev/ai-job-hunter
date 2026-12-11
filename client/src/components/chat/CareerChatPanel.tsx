"use client";

import { Send, Trash2 } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useStreamChat } from "@/hooks/useStreamChat";

const QUICK_PROMPTS = [
  "Critique my Senior Software Engineer resume bullets",
  "Draft a concise cover letter for a Staff Next.js + Node.js role",
  "Prepare 5 system design questions for a MERN lead interview",
];

export function CareerChatPanel() {
  const { messages, streamingText, isStreaming, error, sendMessage, clearHistory } = useStreamChat();
  const [prompt, setPrompt] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim()) return;
    const text = prompt;
    setPrompt("");
    await sendMessage(text);
  };

  return (
    <Card className="flex h-[calc(100vh-10rem)] flex-col p-4">
      <div className="mb-3 flex items-center justify-between border-b border-slate-200 pb-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Career Coach AI (SSE Streaming)</h2>
          <p className="text-xs text-slate-500">
            Grounded in your profile skills and uploaded resume.
          </p>
        </div>
        <Button size="sm" variant="ghost" onClick={clearHistory}>
          <Trash2 className="h-4 w-4" />
          Clear
        </Button>
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto pr-2">
        {messages.length === 0 && !isStreaming && (
          <div className="space-y-2 py-4">
            <p className="text-xs text-slate-500">Try a quick prompt:</p>
            <div className="flex flex-wrap gap-2">
              {QUICK_PROMPTS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => void sendMessage(q)}
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-700 hover:border-indigo-400 hover:bg-indigo-50 cursor-pointer"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((m) => (
          <div
            key={m.id}
            className={`rounded-2xl p-3.5 text-sm whitespace-pre-wrap ${
              m.role === "user"
                ? "ml-auto max-w-[80%] bg-indigo-600 text-white"
                : "mr-auto max-w-[85%] border border-slate-200 bg-slate-50 text-slate-800"
            }`}
          >
            {m.content}
          </div>
        ))}

        {isStreaming && (
          <div className="mr-auto max-w-[85%] rounded-2xl border border-slate-200 bg-slate-50 p-3.5 text-sm text-slate-800 whitespace-pre-wrap">
            {streamingText || "Thinking..."}
          </div>
        )}

        {error && <p className="text-xs text-rose-400">{error}</p>}
      </div>

      <form onSubmit={handleSubmit} className="mt-4 flex gap-2">
        <Input
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="Ask for resume tips, cover letters, or interview prep..."
          disabled={isStreaming}
        />
        <Button type="submit" disabled={isStreaming || !prompt.trim()}>
          <Send className="h-4 w-4" />
          Send
        </Button>
      </form>
    </Card>
  );
}
