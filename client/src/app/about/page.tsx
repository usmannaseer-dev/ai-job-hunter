import { ArrowRight, Code2, Database, KeyRound, ShieldCheck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { GsapAnimator } from "@/components/landing/GsapAnimator";
import { SiteChatWidget } from "@/components/landing/SiteChatWidget";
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
    <GsapAnimator>
      <div className="min-h-screen bg-[#fafaf9] text-slate-900">
        <SiteHeader />

        <main className="mx-auto max-w-5xl px-6 py-16 space-y-16">
          <section className="space-y-5">
            <div data-gsap="hero">
              <Badge>About AI Job Hunter</Badge>
            </div>
            <h1
              data-gsap="hero"
              className="max-w-3xl text-4xl font-extrabold tracking-tight text-slate-950 sm:text-5xl"
            >
              Built to make senior engineering job searches calmer and more honest
            </h1>
            <p
              data-gsap="hero"
              className="max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg"
            >
              Looking for a strong remote role shouldn&apos;t feel like a second full-time job. AI
              Job Hunter started as a personal engineering tool to replace five open job-board tabs
              and a messy spreadsheet with one clean, deduplicated workspace.
            </p>
          </section>

          <section
            data-gsap="reveal"
            className="overflow-hidden rounded-3xl border border-slate-200 bg-white p-2 shadow-xl shadow-slate-200/70"
          >
            <img
              src="/images/about-studio.webp"
              alt="Two software engineers collaborating on architecture in a bright studio"
              width={1200}
              height={675}
              className="h-auto w-full rounded-2xl object-cover"
            />
          </section>

          <section className="grid gap-8 md:grid-cols-2" data-gsap="reveal">
            <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-6">
              <h2 className="text-xl font-bold tracking-tight text-slate-900">
                Why another job tracker?
              </h2>
              <p className="text-sm leading-relaxed text-slate-600">
                Most existing trackers ask for $30–$50/month before you even land an interview, or
                they act like black-box AI wrappers that rewrite your resume into generic filler.
                Instead, this platform focuses on real engineering fundamentals: clean cross-board
                deduplication, clear skill-gap breakdowns, region filtering, and fast local PDF
                parsing.
              </p>
            </div>
            <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-6">
              <h2 className="text-xl font-bold tracking-tight text-slate-900">
                Open-source &amp; portfolio-ready
              </h2>
              <p className="text-sm leading-relaxed text-slate-600">
                Every line of code is public on GitHub so other engineers can fork it, self-host it
                with their own MongoDB Atlas cluster and Gemini key, and inspect the architecture —
                from SHA-256 URL merging to first-party cookie rewrites and automated GitHub Actions
                pipelines.
              </p>
            </div>
          </section>

          <section className="space-y-6">
            <h2 className="text-2xl font-bold tracking-tight text-slate-900" data-gsap="reveal">
              Engineering Principles
            </h2>
            <div className="grid gap-4 md:grid-cols-2" data-gsap="stagger-group">
              {PRINCIPLES.map((p) => (
                <Card key={p.title} data-gsap="stagger-item">
                  <CardHeader>
                    <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 ring-1 ring-indigo-200">
                      <p.icon className="h-5 w-5" />
                    </div>
                    <CardTitle className="text-base">{p.title}</CardTitle>
                    <CardDescription className="leading-relaxed">{p.desc}</CardDescription>
                  </CardHeader>
                  <CardContent />
                </Card>
              ))}
            </div>
          </section>

          <section
            data-gsap="reveal"
            className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-indigo-200 bg-gradient-to-r from-indigo-50 via-white to-emerald-50/60 p-6 sm:p-8"
          >
            <div className="space-y-1">
              <h3 className="text-lg font-bold text-slate-900">
                Want to see it in action or talk architecture?
              </h3>
              <p className="text-sm text-slate-600">
                Launch the one-click recruiter demo on the home page or drop us a quick message.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/"
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                Try Live Demo <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/contact"
                className="rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50"
              >
                Contact Us
              </Link>
            </div>
          </section>
        </main>

        <SiteFooter />
        <SiteChatWidget />
      </div>
    </GsapAnimator>
  );
}
