import { ArrowRight, BarChart3, Bot, Briefcase, Radar, Sparkles } from "lucide-react";
import Link from "next/link";
import { DemoHeroActions } from "@/components/landing/DemoHeroActions";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const FEATURES = [
  {
    icon: Radar,
    title: "Multi-Source Daily Scanner",
    desc: "Deduplicates remote Senior Engineer roles across Remotive, RemoteOK, WeWorkRemotely, and Arbeitnow with SHA-256 link merging.",
  },
  {
    icon: Sparkles,
    title: "AI Match Score & ATS Bullet Rewriter",
    desc: "Scores every role 0–100 against your PDF resume and rewrites 3–4 ATS impact bullets without fabricating experience.",
  },
  {
    icon: Briefcase,
    title: "Kanban Tracker & Auto Interview Prep",
    desc: "Move roles across Saved → Applied → Screening → Interview → Offer with auto-generated system design prep briefs.",
  },
  {
    icon: BarChart3,
    title: "Career Market Intelligence",
    desc: "Interactive Recharts analytics for in-demand stacks, remote regions (Worldwide/US/EMEA/APAC), and salary bands.",
  },
  {
    icon: Bot,
    title: "Streaming Career Coach & URL Importer",
    desc: "Import any Greenhouse, Lever, or Ashby job URL and chat with an SSE-streaming Gemini career coach.",
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
        <div className="flex items-center gap-2">
          <Radar className="h-6 w-6 text-indigo-400" />
          <span className="text-lg font-bold tracking-tight">AI Job Hunter</span>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href="/login"
            className="rounded-lg px-4 py-2 text-sm font-medium text-slate-300 hover:bg-slate-800"
          >
            Sign in
          </Link>
          <Link
            href="/register"
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500"
          >
            Get Started <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-16 space-y-16">
        <section className="mx-auto max-w-3xl text-center space-y-6">
          <Badge>100% Free-Tier Architecture · Next.js 15 + Express MVC + MongoDB Atlas M0</Badge>
          <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">
            AI Job Hunter &amp; Career Intelligence Platform
          </h1>
          <p className="text-lg text-slate-400">
            Built for Senior Software Engineers targeting React, Next.js, Node.js, TypeScript, MERN,
            Shopify/WordPress, and Cloud/AI roles.
          </p>
          <DemoHeroActions />
        </section>

        <section className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f) => (
            <Card key={f.title}>
              <CardHeader>
                <f.icon className="mb-2 h-5 w-5 text-indigo-400" />
                <CardTitle className="text-base">{f.title}</CardTitle>
                <CardDescription>{f.desc}</CardDescription>
              </CardHeader>
              <CardContent />
            </Card>
          ))}
        </section>
      </main>
    </div>
  );
}
