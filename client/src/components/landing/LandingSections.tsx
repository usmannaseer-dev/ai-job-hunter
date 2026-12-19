import {
  ArrowRight,
  BarChart3,
  Bot,
  Briefcase,
  CheckCircle2,
  Cpu,
  Database,
  FileText,
  Globe,
  KeyRound,
  Link2,
  Lock,
  Radar,
  ShieldCheck,
  Sparkles,
  XCircle,
} from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const BOARDS = [
  "Remotive",
  "RemoteOK",
  "We Work Remotely",
  "Arbeitnow",
  "Jobicy",
  "Himalayas",
  "The Muse",
  "Greenhouse / Lever / Ashby URLs",
];

const METRICS = [
  { target: 7, suffix: "+", prefix: "", label: "Live Remote Boards", sub: "Scanned daily at 06:00 PKT" },
  { target: 100, suffix: "%", prefix: "", label: "Duplicate Merging", sub: "SHA-256 company + title dedup" },
  { target: 30, suffix: "d", prefix: "", label: "Atlas M0 Auto-TTL", sub: "Stays well under 512 MB free tier" },
  { target: 0, suffix: "/mo", prefix: "$", label: "Forever Free Stack", sub: "Zero paywalls or subscriptions" },
];

const OLD_WAY = [
  "Opening 5 remote boards every morning and seeing the same reposted roles",
  "Copying job links into a messy spreadsheet with stale notes",
  "Generic AI resume tools that invent frameworks you never used",
  "Paying $39–$59/month for basic job tracking while job hunting",
];

const NEW_WAY = [
  "One deduplicated feed merging cross-board apply links into a single card",
  "Kanban pipeline that auto-generates an Interview Prep Brief on stage move",
  "ATS bullet rewriter grounded strictly in your uploaded PDF resume",
  "100% free-tier architecture with AES-256-GCM encrypted BYOK control",
];

const FEATURES = [
  {
    icon: Radar,
    title: "One clean feed, four remote boards",
    desc: "Scans Remotive, RemoteOK, We Work Remotely, and Arbeitnow every morning. Duplicate posts merge apply links into one card.",
  },
  {
    icon: Sparkles,
    title: "Honest 0–100 resume match scoring",
    desc: "Upload your PDF resume once. Every role gets a clear score, matched technologies, missing skill gaps, and a concise pitch.",
  },
  {
    icon: FileText,
    title: "ATS bullet rewriter without fabrication",
    desc: "Tighten 3–4 impact bullets to mirror a job description's phrasing without inventing frameworks you haven't shipped.",
  },
  {
    icon: Briefcase,
    title: "Kanban tracker with interview prep",
    desc: "Track roles from Saved to Offer. Moving a card to Interview generates a technical and system-design prep brief.",
  },
  {
    icon: Link2,
    title: "Paste any external job URL",
    desc: "Drop any Greenhouse, Lever, Ashby, or company careers link to sanitize, normalize, score, and save it to your tracker.",
  },
  {
    icon: KeyRound,
    title: "Private BYOK & $0/month architecture",
    desc: "Non-AI tools work out of the box at zero cost. Bring your own free Google AI Studio key (encrypted with AES-256-GCM) anytime.",
  },
];

const STEPS = [
  {
    step: "01",
    title: "Drop your PDF resume & preferences",
    desc: "Local pdf-parse extracts your skills in seconds. Pick your target roles, salary floor, and remote regions (Worldwide, US, EMEA, APAC).",
  },
  {
    step: "02",
    title: "Review deduplicated roles each morning",
    desc: "Skip scrolling five tabs. Filter by stack or region, run AI match scores on standout roles, and tailor your resume bullets in one click.",
  },
  {
    step: "03",
    title: "Move cards & walk into interviews prepared",
    desc: "Save shortlisted roles to your tracker. Moving a card to Interview generates a structured technical, system-design, and behavioral prep brief.",
  },
];

const ARCHITECTURE_PILLARS = [
  {
    icon: Cpu,
    title: "Next.js 15 + React 19 App Router",
    desc: "Static prerendering on public pages with a first-party /api/* rewrite proxy so httpOnly JWT cookies work reliably across hosts.",
  },
  {
    icon: Database,
    title: "MongoDB Atlas M0 Engineered",
    desc: "Partial 30-day TTL indexes on unbookmarked jobs, 4,000-char description caps, and compound query indexes keep storage tiny and fast.",
  },
  {
    icon: Lock,
    title: "Host Kill-Switch & AES-256 BYOK",
    desc: "Built-in HOST_AI_MODE (disabled / admin_only / limited) protects host credits while letting any user plug in their own free key.",
  },
];

const TESTIMONIALS = [
  {
    initials: "DB",
    quote:
      "My morning routine used to be 45 minutes of opening the same remote boards and spotting duplicate listings. Now I scan the feed in five minutes and only apply to 80%+ matches.",
    name: "Daniel Brooks",
    role: "Staff Frontend Engineer · React & Next.js",
  },
  {
    initials: "ST",
    quote:
      "The bullet rewriter is the first tool that didn't hallucinate Kubernetes onto my resume. It just tightened the Node.js and TypeScript work I had already shipped.",
    name: "Sana Tariq",
    role: "Senior Full Stack Engineer · MERN & TypeScript",
  },
  {
    initials: "TK",
    quote:
      "Being able to drop a Greenhouse link, see the skill gaps immediately, and keep everything inside a clean Kanban board saved me from spreadsheet chaos.",
    name: "Tomasz Kowalski",
    role: "Lead Platform Engineer · Node.js & Cloud",
  },
];

const STACKS = [
  "React 19",
  "Next.js 15",
  "TypeScript",
  "Node.js",
  "MERN",
  "Shopify Plus",
  "WordPress",
  "Cloud & AI",
];

export function LandingSections() {
  return (
    <>
      {/* Section 2: Board Coverage & Animated KPI Strip */}
      <section className="border-y border-slate-200 bg-white">
        <div className="mx-auto max-w-6xl px-6 py-10 space-y-8">
          <div className="space-y-4">
            <p className="text-center text-xs font-semibold uppercase tracking-widest text-slate-500">
              Aggregating &amp; importing senior engineering roles from
            </p>
            <div className="flex flex-wrap items-center justify-center gap-x-9 gap-y-3 text-sm font-semibold text-slate-700">
              {BOARDS.map((board) => (
                <span key={board} className="tracking-tight">
                  {board}
                </span>
              ))}
            </div>
          </div>

          <div
            className="grid gap-4 border-t border-slate-100 pt-8 sm:grid-cols-2 lg:grid-cols-4"
            data-gsap="stagger-group"
          >
            {METRICS.map((m) => (
              <div
                key={m.label}
                data-gsap="stagger-item"
                className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-5 text-center"
              >
                <p
                  data-gsap="counter"
                  data-target={m.target}
                  data-prefix={m.prefix}
                  data-suffix={m.suffix}
                  className="text-3xl font-extrabold tracking-tight text-slate-900"
                >
                  {m.prefix}
                  {m.target}
                  {m.suffix}
                </p>
                <p className="mt-1 text-sm font-semibold text-slate-800">{m.label}</p>
                <p className="text-xs text-slate-500">{m.sub}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Section 3: Before vs. After Comparison */}
      <section className="mx-auto max-w-6xl px-6 py-20" data-gsap="reveal">
        <div className="mx-auto mb-12 max-w-2xl text-center space-y-3">
          <p className="text-xs font-semibold uppercase tracking-widest text-indigo-600">
            A Quieter Workflow
          </p>
          <h2 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Why senior engineers switch from spreadsheets to AI Job Hunter
          </h2>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <div className="rounded-3xl border border-slate-200 bg-white p-7 shadow-xs space-y-4">
            <Badge variant="secondary">The Old Way</Badge>
            <h3 className="text-lg font-bold text-slate-900">Noisy tabs &amp; manual guesswork</h3>
            <ul className="space-y-3 text-sm text-slate-600">
              {OLD_WAY.map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-3xl border border-indigo-200 bg-indigo-50/40 p-7 shadow-sm space-y-4">
            <Badge variant="default">With AI Job Hunter</Badge>
            <h3 className="text-lg font-bold text-slate-900">Structured, signal-first job search</h3>
            <ul className="space-y-3 text-sm text-slate-700">
              {NEW_WAY.map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Section 5: Feature Bento Grid */}
      <section id="features" className="border-y border-slate-200 bg-white">
        <div className="mx-auto max-w-6xl px-6 py-20">
          <div className="mx-auto mb-12 max-w-2xl text-center space-y-3" data-gsap="reveal">
            <p className="text-xs font-semibold uppercase tracking-widest text-indigo-600">
              Built for Working Engineers
            </p>
            <h2 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              Everything you need for a calm, structured job search
            </h2>
            <p className="text-slate-600">
              No cluttered job-board ads, no fake urgency, and no $49/month subscriptions. Just clean
              tooling built around how senior engineers evaluate roles.
            </p>
          </div>

          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3" data-gsap="stagger-group">
            {FEATURES.map((f) => (
              <Card
                key={f.title}
                data-gsap="stagger-item"
                className="transition-all duration-200 hover:-translate-y-1 hover:border-indigo-300 hover:shadow-md"
              >
                <CardHeader>
                  <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 ring-1 ring-indigo-200/80">
                    <f.icon className="h-5 w-5" />
                  </div>
                  <CardTitle className="text-base">{f.title}</CardTitle>
                  <CardDescription className="leading-relaxed">{f.desc}</CardDescription>
                </CardHeader>
                <CardContent />
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Section 6: How It Works with Editorial Photography */}
      <section id="how-it-works" className="mx-auto max-w-6xl px-6 py-20">
        <div className="grid items-center gap-12 lg:grid-cols-2">
          <div className="space-y-8" data-gsap="reveal">
            <div className="space-y-3">
              <p className="text-xs font-semibold uppercase tracking-widest text-indigo-600">
                How It Works
              </p>
              <h2 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
                From resume upload to interview prep in three steps
              </h2>
              <p className="text-slate-600">
                Set up your profile once and let the daily scanner keep fresh, deduplicated roles
                waiting whenever you sit down with your morning coffee.
              </p>
            </div>

            <div className="space-y-6">
              {STEPS.map((s) => (
                <div key={s.step} className="flex gap-4">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-indigo-200 bg-indigo-50 font-mono text-xs font-bold text-indigo-700">
                    {s.step}
                  </span>
                  <div className="space-y-1">
                    <h3 className="text-base font-semibold text-slate-900">{s.title}</h3>
                    <p className="text-sm leading-relaxed text-slate-600">{s.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="relative" data-gsap="reveal">
            <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white p-2 shadow-xl shadow-slate-200/70">
              <img
                src="/images/workflow-desk.webp"
                alt="Developer reviewing a printed resume beside a minimalist keyboard in morning daylight"
                width={1100}
                height={825}
                loading="lazy"
                className="h-auto w-full rounded-2xl object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Section 7: Architecture & Engineering Standards */}
      <section className="border-y border-slate-200 bg-slate-50/80">
        <div className="mx-auto max-w-6xl px-6 py-20">
          <div className="mx-auto mb-12 max-w-2xl text-center space-y-3" data-gsap="reveal">
            <p className="text-xs font-semibold uppercase tracking-widest text-indigo-600">
              Under the Hood
            </p>
            <h2 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              Engineered to senior production standards
            </h2>
            <p className="text-slate-600">
              Built as a transparent open-source monorepo you can inspect, audit, and self-host.
            </p>
          </div>

          <div className="grid gap-5 md:grid-cols-3" data-gsap="stagger-group">
            {ARCHITECTURE_PILLARS.map((item) => (
              <Card key={item.title} data-gsap="stagger-item" className="p-6 space-y-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 text-white">
                  <item.icon className="h-5 w-5" />
                </div>
                <h3 className="text-base font-bold text-slate-900">{item.title}</h3>
                <p className="text-sm leading-relaxed text-slate-600">{item.desc}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Section 8: About Preview & Target Engineering Stacks */}
      <section className="mx-auto max-w-6xl px-6 py-20">
        <div className="grid items-center gap-12 lg:grid-cols-2">
          <div
            className="order-2 overflow-hidden rounded-3xl border border-slate-200 bg-white p-2 shadow-xl shadow-slate-200/70 lg:order-1"
            data-gsap="reveal"
          >
            <img
              src="/images/about-studio.webp"
              alt="Two software engineers discussing system architecture in a sunlit studio"
              width={1200}
              height={675}
              loading="lazy"
              className="h-auto w-full rounded-2xl object-cover"
            />
          </div>

          <div className="order-1 space-y-6 lg:order-2" data-gsap="reveal">
            <p className="text-xs font-semibold uppercase tracking-widest text-indigo-600">
              Why We Built This
            </p>
            <h2 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              Designed by engineers who got tired of noisy job boards
            </h2>
            <p className="text-sm leading-relaxed text-slate-600">
              Most job tools either lock basic tracking behind a monthly subscription or spam you
              with irrelevant listings. AI Job Hunter is an open-source, production-tested monorepo
              focused specifically on senior web, full-stack, commerce, and AI roles — with clear
              data, honest match explanations, and full control over your own API key.
            </p>

            <div className="flex flex-wrap gap-2">
              {STACKS.map((stack) => (
                <Badge key={stack} variant="secondary">
                  {stack}
                </Badge>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                href="/about"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 shadow-xs hover:bg-slate-50"
              >
                Read the full story <ArrowRight className="h-4 w-4" />
              </Link>
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
                <ShieldCheck className="h-4 w-4 text-emerald-600" />
                Zero tracking pixels · Open source
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Section 9: Engineer Feedback / Testimonials */}
      <section className="border-y border-slate-200 bg-white">
        <div className="mx-auto max-w-6xl px-6 py-20">
          <div className="mx-auto mb-12 max-w-2xl text-center space-y-3" data-gsap="reveal">
            <p className="text-xs font-semibold uppercase tracking-widest text-indigo-600">
              From the Community
            </p>
            <h2 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              Practical feedback from senior engineers
            </h2>
          </div>

          <div className="grid gap-5 md:grid-cols-3" data-gsap="stagger-group">
            {TESTIMONIALS.map((t) => (
              <Card
                key={t.name}
                data-gsap="stagger-item"
                className="flex flex-col justify-between bg-slate-50/70 p-6"
              >
                <p className="text-sm leading-relaxed text-slate-700">&ldquo;{t.quote}&rdquo;</p>
                <div className="mt-6 flex items-center gap-3 border-t border-slate-200 pt-4">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-indigo-100 text-xs font-bold text-indigo-700">
                    {t.initials}
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{t.name}</p>
                    <p className="text-xs text-slate-500">{t.role}</p>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Capabilities Strip */}
      <section className="mx-auto max-w-6xl px-6 pt-16" data-gsap="reveal">
        <div className="grid gap-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs sm:grid-cols-3">
          <div className="flex items-start gap-3">
            <Globe className="mt-0.5 h-5 w-5 shrink-0 text-indigo-600" />
            <div>
              <p className="text-sm font-semibold text-slate-900">Remote Region Filtering</p>
              <p className="text-xs text-slate-600">
                Filter Worldwide, US, EMEA, and APAC listings without guessing time zones.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <BarChart3 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
            <div>
              <p className="text-sm font-semibold text-slate-900">Live Market Insights</p>
              <p className="text-xs text-slate-600">
                See which skills and salary bands are actually trending across scanned boards.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Bot className="mt-0.5 h-5 w-5 shrink-0 text-sky-600" />
            <div>
              <p className="text-sm font-semibold text-slate-900">SSE Career Coach</p>
              <p className="text-xs text-slate-600">
                Stream resume critiques and system-design prep grounded in your saved profile.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Section 11: Security, Privacy & Free-Forever Breakdown */}
      <section id="security" className="mx-auto max-w-6xl px-6 py-20" data-gsap="reveal">
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-3xl border border-slate-200 bg-white p-7 shadow-xs space-y-4">
            <Badge variant="success">Security &amp; CV Privacy</Badge>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900">
              Your CV &amp; keys stay strictly under your control
            </h2>
            <ul className="space-y-3 text-sm text-slate-600">
              <li className="flex items-start gap-2.5">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                <span>
                  <strong>Local-Only CV Privacy Mode:</strong> Keep CV parsing, hybrid RAG search,
                  and match scoring 100% local — external AI providers require explicit consent.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <Lock className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
                <span>
                  <strong>AES-256-GCM BYOK &amp; Hardened Auth:</strong> Personal API keys are
                  encrypted at rest, never returned to the browser, and protected by CSRF + rotating
                  30-day refresh tokens.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                <span>
                  <strong>One-Click Delete CV &amp; Account:</strong> Deleting your CV purges all
                  indexed RAG vectors immediately; account deletion cascades across every collection.
                </span>
              </li>
            </ul>
            <div className="pt-1">
              <Link
                href="/ai-transparency"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600 hover:underline"
              >
                Inspect AI Transparency &amp; Provider Status <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

          <div className="rounded-3xl border border-indigo-200 bg-indigo-50/40 p-7 shadow-xs space-y-4">
            <Badge variant="default">100% Free-Forever Breakdown</Badge>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900">
              Zero credit cards, zero paywalls, zero surprises
            </h2>
            <div className="divide-y divide-indigo-200/70 text-sm">
              {[
                { layer: "Frontend Hosting", stack: "Vercel Hobby (Next.js 15 App Router)", cost: "$0/mo" },
                { layer: "API & Cron Sync", stack: "Render / Vercel Serverless + GitHub Actions", cost: "$0/mo" },
                { layer: "Database & RAG", stack: "MongoDB Atlas M0 (512 MB + 30-day TTL)", cost: "$0/mo" },
                { layer: "AI & Embeddings", stack: "Local Rule + Free Tier Router (Gemini/Groq/HF)", cost: "$0/mo" },
              ].map((row) => (
                <div key={row.layer} className="flex items-center justify-between py-2.5 gap-3">
                  <div>
                    <p className="font-semibold text-slate-900">{row.layer}</p>
                    <p className="text-xs text-slate-600">{row.stack}</p>
                  </div>
                  <Badge variant="success">{row.cost}</Badge>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Section 15: Editorial Closing CTA Banner */}
      <section className="mx-auto max-w-6xl px-6 pb-20" data-gsap="reveal">
        <div className="rounded-3xl border border-indigo-200 bg-gradient-to-br from-indigo-50 via-white to-emerald-50/50 p-8 text-center shadow-lg shadow-indigo-100/50 sm:p-14 space-y-5">
          <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-white px-3.5 py-1 text-xs font-semibold text-indigo-700 shadow-xs">
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
            One-click demo · No credit card required
          </div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Ready to bring order to your next senior role search?
          </h2>
          <p className="mx-auto max-w-xl text-sm text-slate-600">
            Jump straight into the pre-seeded recruiter demo, create your free account, or reach out
            if you&apos;d like to collaborate.
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Link
              href="/register"
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700"
            >
              Create Free Account <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/contact"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-slate-800 hover:bg-slate-50"
            >
              Contact Us
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
