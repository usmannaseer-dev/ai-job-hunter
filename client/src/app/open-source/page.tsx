import { ArrowUpRight, Code2, Database, Globe, ShieldCheck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { SUPPORTED_BOARD_COUNT, SUPPORTED_JOB_BOARDS } from "@/lib/jobBoards";

export const metadata: Metadata = {
  title: "Open Source & Free-Tier Architecture",
  description: `How AI Job Hunter runs at $0/month on permanent free tiers with ${SUPPORTED_BOARD_COUNT} attributed job boards and MIT-licensed code.`,
};

const FREE_STACK = [
  { layer: "Frontend Hosting", stack: "Vercel Hobby (Next.js 15 App Router)", cost: "$0/mo" },
  { layer: "API & Daily Sync", stack: "Render Free / Vercel Serverless + GitHub Actions", cost: "$0/mo" },
  { layer: "Database & RAG", stack: "MongoDB Atlas M0 (512 MB + 30-day TTL)", cost: "$0/mo" },
  { layer: "AI & Embeddings", stack: "Local Rule Engine + Free-Tier Router (Gemini / Groq / HF)", cost: "$0/mo" },
];

export default function OpenSourcePage() {
  return (
    <div className="min-h-screen bg-[var(--bg-page)] text-[var(--text-primary)]">
      <SiteHeader />
      <main id="main-content" className="mx-auto max-w-5xl px-6 py-16 space-y-12">
        <header className="space-y-4">
          <Badge>MIT Licensed · 100% Free-Tier Native</Badge>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-950 sm:text-5xl">
            Open-Source Architecture &amp; Free-Forever Stack
          </h1>
          <p className="max-w-3xl text-base leading-relaxed text-slate-600">
            AI Job Hunter is engineered to run permanently on free developer infrastructure without
            credit cards, paywalls, or hidden telemetry. Inspect the source, audit our prompts, or
            deploy your own instance.
          </p>
          <div className="flex flex-wrap gap-3 pt-1">
            <a
              href="https://github.com/usmannaseer-dev/ai-job-hunter"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-indigo-700"
            >
              View GitHub Repository <ArrowUpRight className="h-4 w-4" />
            </a>
            <Link
              href="/ai-transparency"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50"
            >
              AI Transparency Report
            </Link>
          </div>
        </header>

        <section className="grid gap-6 lg:grid-cols-2">
          <Card className="p-6 space-y-4">
            <div className="flex items-center gap-2 text-indigo-700">
              <Database className="h-5 w-5" />
              <h2 className="text-lg font-bold text-slate-900">$0/mo Infrastructure Breakdown</h2>
            </div>
            <div className="divide-y divide-slate-200 text-sm">
              {FREE_STACK.map((row) => (
                <div key={row.layer} className="flex items-center justify-between py-3 gap-3">
                  <div>
                    <p className="font-semibold text-slate-900">{row.layer}</p>
                    <p className="text-xs text-slate-600">{row.stack}</p>
                  </div>
                  <Badge variant="success">{row.cost}</Badge>
                </div>
              ))}
            </div>
          </Card>

          <Card className="p-6 space-y-4">
            <div className="flex items-center gap-2 text-emerald-700">
              <ShieldCheck className="h-5 w-5" />
              <h2 className="text-lg font-bold text-slate-900">Engineering Guardrails</h2>
            </div>
            <ul className="space-y-2.5 text-sm text-slate-600">
              <li>
                <strong>Storage Budget:</strong> Partial 30-day TTL indexes on unbookmarked jobs and
                4,000-char description caps keep MongoDB Atlas M0 well below 512 MB.
              </li>
              <li>
                <strong>Zero-Key Fallback:</strong> All discovery, matching, ATS analysis, and
                interview prep work offline with zero paid API keys.
              </li>
              <li>
                <strong>Strict Isolation:</strong> Every RAG retrieval filters strictly by{" "}
                <code>ownerId</code> and guards against prompt injection.
              </li>
            </ul>
          </Card>
        </section>

        <section className="rounded-3xl border border-slate-200 bg-white p-7 space-y-4">
          <div className="flex items-center gap-2 text-indigo-700">
            <Globe className="h-5 w-5" />
            <h2 className="text-xl font-bold text-slate-900">
              {SUPPORTED_BOARD_COUNT} Attributed Public Job Sources
            </h2>
          </div>
          <p className="text-sm text-slate-600">
            Every aggregated listing links directly back to the original job board and respects
            public API/RSS terms of service.
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            {SUPPORTED_JOB_BOARDS.map((board) => (
              <a
                key={board.id}
                href={board.url}
                target="_blank"
                rel="noreferrer"
                className="flex items-center justify-between rounded-2xl border border-slate-200 bg-slate-50/70 p-4 transition-colors hover:border-indigo-300"
              >
                <div>
                  <p className="text-sm font-bold text-slate-900">{board.name}</p>
                  <p className="text-xs text-slate-500">{board.attribution}</p>
                </div>
                <Code2 className="h-4 w-4 shrink-0 text-indigo-600" />
              </a>
            ))}
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
