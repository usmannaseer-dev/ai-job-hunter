"use client";

import { ArrowRight, MessageCircle, Send, Sparkles, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { QUICK_QUESTIONS, getSiteAssistantReply, type AssistantReply } from "@/lib/siteAssistant";

interface WidgetMessage {
  id: string;
  role: "user" | "bot";
  text: string;
  link?: AssistantReply["link"];
}

const INITIAL_MESSAGES: WidgetMessage[] = [
  {
    id: "welcome",
    role: "bot",
    text: "Hi! I'm the AI Job Hunter assistant. Ask me anything about features, supported job boards, free-tier hosting, BYOK API keys, or trying the live demo.",
  },
];

export function SiteChatWidget() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<WidgetMessage[]>(INITIAL_MESSAGES);
  const [typing, setTyping] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, typing, open]);

  const askQuestion = (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || typing) return;

    const userMsg: WidgetMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      text: trimmed,
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setTyping(true);

    const reply = getSiteAssistantReply(trimmed);
    setTimeout(() => {
      setMessages((prev) => [
        ...prev,
        {
          id: `b-${Date.now()}`,
          role: "bot",
          text: reply.text,
          link: reply.link,
        },
      ]);
      setTyping(false);
    }, 220);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    askQuestion(input);
  };

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end">
      {open && (
        <div
          role="dialog"
          aria-label="AI Job Hunter Assistant"
          className="mb-3 flex h-[480px] w-[360px] max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl shadow-slate-900/15"
        >
          <div className="flex items-center justify-between border-b border-slate-200 bg-slate-900 px-4 py-3.5 text-white">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-500 text-white">
                <Sparkles className="h-4 w-4" />
              </span>
              <div>
                <p className="text-sm font-semibold leading-tight">AI Job Hunter Assistant</p>
                <p className="text-[11px] text-slate-300">Instant webapp answers · Always free</p>
              </div>
            </div>
            <button
              type="button"
              aria-label="Close assistant chat"
              onClick={() => setOpen(false)}
              className="rounded-lg p-1.5 text-slate-300 transition-colors hover:bg-slate-800 hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto bg-slate-50/70 p-4">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${msg.role === "user" ? "items-end" : "items-start"}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                    msg.role === "user"
                      ? "bg-indigo-600 text-white"
                      : "border border-slate-200 bg-white text-slate-700 shadow-2xs"
                  }`}
                >
                  <p>{msg.text}</p>
                  {msg.link && (
                    <Link
                      href={msg.link.href}
                      onClick={() => setOpen(false)}
                      className="mt-2 inline-flex items-center gap-1 font-semibold text-indigo-600 hover:underline"
                    >
                      {msg.link.label} <ArrowRight className="h-3 w-3" />
                    </Link>
                  )}
                </div>
              </div>
            ))}

            {typing && (
              <div className="inline-block rounded-2xl border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-400">
                Typing...
              </div>
            )}

            {messages.length <= 2 && !typing && (
              <div className="pt-1 space-y-1.5">
                <p className="text-[11px] font-medium text-slate-400">Quick questions:</p>
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_QUESTIONS.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => askQuestion(q)}
                      className="rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 transition-colors hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700 cursor-pointer"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <form
            onSubmit={handleSubmit}
            className="flex items-center gap-2 border-t border-slate-200 bg-white p-3"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask anything about AI Job Hunter..."
              className="h-9 flex-1 rounded-xl border border-slate-300 bg-white px-3 text-xs text-slate-900 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            />
            <button
              type="submit"
              aria-label="Send chat message"
              disabled={!input.trim() || typing}
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white transition-colors hover:bg-indigo-700 disabled:opacity-50 cursor-pointer"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      )}

      <button
        type="button"
        aria-label={open ? "Close AI Job Hunter Assistant" : "Open AI Job Hunter Assistant"}
        onClick={() => setOpen((v) => !v)}
        className="relative inline-flex h-14 w-14 items-center justify-center rounded-full bg-indigo-600 text-white shadow-xl shadow-indigo-600/30 transition-transform duration-200 hover:scale-105 hover:bg-indigo-700 cursor-pointer"
      >
        {open ? <X className="h-6 w-6" /> : <MessageCircle className="h-6 w-6" />}
        {!open && (
          <span className="absolute right-0.5 top-0.5 flex h-3.5 w-3.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex h-3.5 w-3.5 rounded-full border-2 border-white bg-emerald-500" />
          </span>
        )}
      </button>
    </div>
  );
}
