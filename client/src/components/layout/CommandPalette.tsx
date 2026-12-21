"use client";

import {
  BarChart3,
  Briefcase,
  Command,
  Dna,
  FileStack,
  Kanban,
  LayoutDashboard,
  MessageSquare,
  Search,
  Settings,
  Sparkles,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

const COMMANDS = [
  { href: "/dashboard", label: "Overview", keywords: "home summary dashboard", icon: LayoutDashboard },
  { href: "/dashboard/career-dna", label: "Career DNA", keywords: "profile experience projects goals", icon: Dna },
  { href: "/dashboard/jobs", label: "Job Feed", keywords: "search remote roles import url", icon: Briefcase },
  { href: "/dashboard/resumes", label: "Resume Manager", keywords: "cv versions tailor bullets", icon: FileStack },
  { href: "/dashboard/tracker", label: "Application Tracker", keywords: "kanban interview reminders", icon: Kanban },
  { href: "/dashboard/insights", label: "Market Insights & Gap Predictor", keywords: "salary skills companies", icon: BarChart3 },
  { href: "/dashboard/ai-studio", label: "AI Career Studio", keywords: "ats cover letter mock interview roadmap", icon: Sparkles },
  { href: "/dashboard/chat", label: "Career Coach AI", keywords: "copilot stream chat", icon: MessageSquare },
  { href: "/dashboard/settings", label: "Profile, CV & Privacy Settings", keywords: "byok keys upload delete", icon: Settings },
];

export function CommandPalette() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((v) => !v);
      } else if (e.key === "Escape") {
        setOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const filtered = COMMANDS.filter((c) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return c.label.toLowerCase().includes(q) || c.keywords.includes(q);
  });

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="mb-3 flex w-full items-center justify-between rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 text-xs text-slate-500 transition-colors hover:border-indigo-300 hover:text-slate-900 cursor-pointer"
      >
        <span className="inline-flex items-center gap-2">
          <Search className="h-3.5 w-3.5" />
          Quick jump...
        </span>
        <kbd className="inline-flex items-center gap-0.5 rounded border border-slate-300 bg-white px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-600">
          <Command className="h-2.5 w-2.5" />K
        </kbd>
      </button>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Command palette"
          className="fixed inset-0 z-50 flex items-start justify-center bg-slate-900/40 p-4 pt-24 backdrop-blur-xs"
          onClick={() => setOpen(false)}
        >
          <div
            className="w-full max-w-lg overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2 border-b border-slate-200 px-4 py-3">
              <Search className="h-4 w-4 text-slate-400" />
              <input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Jump to Career DNA, Job Feed, Resumes, Tracker..."
                className="w-full bg-transparent text-sm text-slate-900 outline-none placeholder:text-slate-400"
              />
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-md border border-slate-200 px-1.5 py-0.5 text-[11px] text-slate-500 cursor-pointer"
              >
                ESC
              </button>
            </div>

            <div className="max-h-80 overflow-y-auto p-2 space-y-1">
              {filtered.length === 0 ? (
                <p className="px-3 py-6 text-center text-xs text-slate-500">
                  No matching workspace views.
                </p>
              ) : (
                filtered.map((item) => (
                  <button
                    key={item.href}
                    type="button"
                    onClick={() => {
                      setOpen(false);
                      setQuery("");
                      router.push(item.href);
                    }}
                    className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-slate-800 hover:bg-indigo-50 hover:text-indigo-700 cursor-pointer"
                  >
                    <item.icon className="h-4 w-4 text-indigo-600" />
                    <span>{item.label}</span>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
