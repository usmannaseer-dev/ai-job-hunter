import { ArrowRight, Code2, Database, KeyRound, ShieldCheck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "About — AI Job Hunter",
  description:
    "The story, engineering principles, and zero-cost architecture behind AI Job Hunter.",
};

const PRINCIPLES = [
  {
    icon: ShieldCheck,
    title: "Zero-cost by design",
    desc: "Every infrastructure choice — Vercel Hobby, MongoDB Atlas M0 with 30-day partial TTL cleanup, public job feeds, and GitHub Actions — stays permanently free.",
  },
  {
    icon: KeyRound,
    title: "Your API key, your control",
    desc: "Non-AI features work with zero keys. When you want AI match scoring or resume tailoring, you can connect your own free Google AI Studio key encrypted with AES-256-GCM.",
  },
  {
    icon: Code2,
    title: "Honest resume assistance",
    desc: "Good senior engineers don't need inflated buzzwords. Our bullet rewriter aligns your real experience to job descriptions without fabricating skills.",
  },
  {
    icon: Database,
    title: "Production MVC & clean tests",
    desc: "Strict TypeScript across Next.js 15 and Express 5 MVC, Zod input validation, httpOnly first-party cookies, and offline mongodb-memory-server integration tests.",
  },
];

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <SiteHeader />

      <main className="mx-auto max-w-5xl px-6 py-16 space-y-16">
        <section className="space-y-5">
          <Badge>About AI Job Hunter</Badge>
          <h1 className="max-w-3xl text-4xl font-extrabold tracking-tight sm:text-5xl">
            Built to make senior engineering job searches calmer and more honest
          </h1>
          <p className="max-w-2xl text-base leading-relaxed text-slate-400 sm:text-lg">
            Looking for a strong remote role shouldn&apos;t feel like a second full-time job. AI Job
            Hunter started as a personal engineering tool to replace five open job-board tabs and a
            messy spreadsheet with one clean, deduplicated workspace.
          </p>
        </section>

        <section className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900 shadow-2xl">
          <img
            src="/images/about-studio.webp"
            alt="Two software engineers collaborating on architecture in a bright studio"
            width={1200}
            height={675}
            className="h-auto w-full object-cover"
          />
        </section>

        <section className="grid gap-8 md:grid-cols-2">
          <div className="space-y-3">
            <h2 className="text-2xl font-bold tracking-tight">Why another job tracker?</h2>
            <p className="text-sm leading-relaxed text-slate-400">
              Most existing trackers ask for $30–$50/month before you even land an interview, or
              they act like black-box AI wrappers that rewrite your resume into generic filler.
              Instead, this platform focuses on real engineering fundamentals: clean cross-board
              deduplication, clear skill-gap breakdowns, region filtering, and fast local PDF
              parsing.
            </p>
          </div>
          <div className="space-y-3">
            <h2 className="text-2xl font-bold tracking-tight">Open-source &amp; portfolio-ready</h2>
            <p className="text-sm leading-relaxed text-slate-400">
              Every line of code is public on GitHub so other engineers can fork it, self-host it
              with their own MongoDB Atlas cluster and Gemini key, and inspect the architecture —
              from SHA-256 URL merging to first-party cookie rewrites and automated GitHub Actions
              pipelines.
            </p>
          </div>
        </section>

        <section className="space-y-6">
          <h2 className="text-2xl font-bold tracking-tight">Engineering Principles</h2>
          <div className="grid gap-4 md:grid-cols-2">
            {PRINCIPLES.map((p) => (
              <Card key={p.title} className="bg-slate-900/50">
                <CardHeader>
                  <p.icon className="mb-2 h-5 w-5 text-indigo-400" />
                  <CardTitle className="text-base">{p.title}</CardTitle>
                  <CardDescription className="leading-relaxed">{p.desc}</CardDescription>
                </CardHeader>
                <CardContent />
              </Card>
            ))}
          </div>
        </section>

        <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-800 bg-slate-900/60 p-6 sm:p-8">
          <div className="space-y-1">
            <h3 className="text-lg font-semibold">Want to see it in action or talk architecture?</h3>
            <p className="text-sm text-slate-400">
              Launch the one-click recruiter demo on the home page or drop us a quick message.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-indigo-500"
            >
              Try Live Demo <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/contact"
              className="rounded-lg border border-slate-700 px-5 py-2.5 text-sm font-medium text-slate-200 hover:bg-slate-800"
            >
              Contact Us
            </Link>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
