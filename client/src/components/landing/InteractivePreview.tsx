"use client";

import { CheckCircle2, FileText, GraduationCap, Sparkles } from "lucide-react";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

type PreviewTab = "match" | "bullets" | "interview";

const TABS: Array<{ id: PreviewTab; label: string; icon: typeof Sparkles }> = [
  { id: "match", label: "AI Role Match", icon: Sparkles },
  { id: "bullets", label: "ATS Bullet Rewriter", icon: FileText },
  { id: "interview", label: "Interview Prep Brief", icon: GraduationCap },
];

export function InteractivePreview() {
  const [tab, setTab] = useState<PreviewTab>("match");

  return (
    <section className="mx-auto max-w-6xl px-6 py-20" data-gsap="reveal">
      <div className="mx-auto mb-10 max-w-2xl text-center space-y-3">
        <p className="text-xs font-semibold uppercase tracking-widest text-indigo-600">
          Inside the Workspace
        </p>
        <h2 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
          Preview what you actually get on every listing
        </h2>
        <p className="text-slate-600">
          Click through the tabs below to inspect how AI Job Hunter turns raw job posts into
          actionable engineering intelligence.
        </p>
      </div>

      <div className="mx-auto max-w-4xl overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl shadow-slate-200/60">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50/80 px-5 py-3.5">
          <div className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
            <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
          </div>
          <div className="flex flex-wrap gap-1.5">
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer",
                  tab === t.id
                    ? "bg-indigo-600 text-white shadow-xs"
                    : "text-slate-600 hover:bg-slate-200/70 hover:text-slate-900"
                )}
              >
                <t.icon className="h-3.5 w-3.5" />
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div className="p-6 sm:p-8">
          {tab === "match" && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="text-lg font-bold text-slate-900">
                    Staff Full Stack Engineer (Next.js + Node.js)
                  </h3>
                  <p className="text-sm text-slate-500">
                    Linearity Cloud · Worldwide Remote · $155k – $195k
                  </p>
                </div>
                <Badge variant="success">94% Match Score</Badge>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4 space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
                    Matched Skills
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {["React 19", "Next.js 15", "TypeScript", "Node.js", "MongoDB"].map((s) => (
                      <Badge key={s} variant="success">
                        {s}
                      </Badge>
                    ))}
                  </div>
                </div>
                <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-4 space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-amber-800">
                    Skill Gaps to Address
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    <Badge variant="warning">Rust (Nice to have)</Badge>
                  </div>
                  <p className="text-xs text-slate-600">
                    Tip: Emphasize your high-throughput TypeScript API &amp; caching work.
                  </p>
                </div>
              </div>
            </div>
          )}

          {tab === "bullets" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-slate-900">
                  ATS-Aligned Impact Bullets (Zero Fabricated Skills)
                </h3>
                <Badge>3 Bullets Tailored</Badge>
              </div>
              <ul className="space-y-3 text-sm text-slate-700">
                <li className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  <span>
                    Architected a Next.js 15 + Express TypeScript MVC monorepo with first-party
                    cookie proxying, cutting auth latency and eliminating cross-domain session bugs.
                  </span>
                </li>
                <li className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  <span>
                    Engineered SHA-256 cross-board deduplication and MongoDB partial TTL indexes to
                    keep multi-source ingestion permanently within 512 MB free-tier limits.
                  </span>
                </li>
                <li className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  <span>
                    Built deterministic offline integration tests with Vitest, Supertest, and
                    mongodb-memory-server running in under 6 seconds on GitHub Actions.
                  </span>
                </li>
              </ul>
            </div>
          )}

          {tab === "interview" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-slate-900">
                  Auto-Generated Interview Prep Brief (Triggered on Interview Stage)
                </h3>
                <Badge variant="default">Interview Stage</Badge>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-4 space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-indigo-700">
                    System Design Prompt
                  </p>
                  <p className="text-sm text-slate-700">
                    Design a multi-source job aggregation and deduplication pipeline that stays
                    under a strict 512 MB storage budget and handles cold-starting serverless APIs.
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                    Core Technical Topics
                  </p>
                  <ul className="list-disc pl-4 text-sm text-slate-700 space-y-1">
                    <li>Next.js 15 App Router caching &amp; SSE streaming</li>
                    <li>MongoDB compound &amp; partial TTL indexing</li>
                    <li>Zero-trust BYOK AES-256-GCM secret handling</li>
                  </ul>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
