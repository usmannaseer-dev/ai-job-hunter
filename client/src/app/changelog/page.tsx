import type { Metadata } from "next";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { SUPPORTED_BOARD_COUNT } from "@/lib/jobBoards";

export const metadata: Metadata = {
  title: "Changelog",
  description: "Recent product updates, improvements, and milestones in AI Job Hunter.",
};

const RELEASES = [
  {
    version: "v1.4.0",
    date: "2026-12-20",
    title: "Credibility, Theme Contrast Polish & Trust Pages",
    items: [
      `Unified all job-board references to one source of truth (${SUPPORTED_BOARD_COUNT} supported boards).`,
      "Replaced technical backend wake-up banners with graceful exponential-backoff demo loading.",
      "Fixed theme accent mapping and Soft Dusk mode text/surface contrast across all sections.",
      "Added /open-source, /changelog, /privacy, /terms, and /cookies pages.",
    ],
  },
  {
    version: "v1.3.0",
    date: "2026-12-19",
    title: "Hybrid RAG, AI Career Studio & AI Transparency",
    items: [
      "Launched grounded Resume Diffs with [chunkId] citations and zero-fabrication guardrails.",
      "Added AI Career Studio: ATS Gap Analysis, Cover Letter & Follow-Up, JD Red-Flag Analyzer, Mock Interview, and Skill Roadmap.",
      "Published /ai-transparency with live router status and explicit CV consent controls.",
    ],
  },
  {
    version: "v1.2.0",
    date: "2026-12-18",
    title: "Multi-Provider Free AI Router & Hardened Auth",
    items: [
      "Added free-first AI router supporting Gemini, Groq, OpenRouter (:free), Cloudflare, Hugging Face, and Local Rule fallback.",
      "Upgraded auth with 30-day rotating hashed refresh tokens, double-submit CSRF, login lockout, and RBAC.",
    ],
  },
];

export default function ChangelogPage() {
  return (
    <div className="min-h-screen bg-[var(--bg-page)] text-[var(--text-primary)]">
      <SiteHeader />
      <main id="main-content" className="mx-auto max-w-4xl px-6 py-16 space-y-10">
        <header className="space-y-3">
          <Badge>Product Updates</Badge>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-950 sm:text-5xl">
            Changelog
          </h1>
          <p className="text-base text-slate-600">
            A clear record of shipped features, privacy improvements, and reliability upgrades.
          </p>
        </header>

        <div className="space-y-6">
          {RELEASES.map((release) => (
            <Card key={release.version} className="p-6 space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="default">{release.version}</Badge>
                <span className="text-xs font-medium text-slate-500">{release.date}</span>
              </div>
              <h2 className="text-lg font-bold text-slate-900">{release.title}</h2>
              <ul className="list-disc pl-5 space-y-1.5 text-sm text-slate-600">
                {release.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </Card>
          ))}
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
