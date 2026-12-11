import {
  ArrowRight,
  BarChart3,
  Bot,
  Briefcase,
  CheckCircle2,
  FileText,
  Globe,
  KeyRound,
  Link2,
  Radar,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

const BOARDS = [
  "Remotive",
  "RemoteOK",
  "We Work Remotely",
  "Arbeitnow",
  "Greenhouse URLs",
  "Lever & Ashby",
];

const FEATURES = [
  {
    icon: Radar,
    title: "One clean feed, four remote boards",
    desc: "We scan Remotive, RemoteOK, We Work Remotely, and Arbeitnow every morning at 06:00 PKT. Duplicate posts matching company + title merge their apply links into one card.",
  },
  {
    icon: Sparkles,
    title: "Honest 0–100 resume match scoring",
    desc: "Upload your PDF resume once. Every role gets a clear score, matched technologies, missing skill gaps, and a short pitch you can actually send to a hiring manager.",
  },
  {
    icon: FileText,
    title: "ATS bullet rewriter without fabrication",
    desc: "Tighten 3–4 impact bullets to mirror a job description's language without inventing frameworks or years of experience you don't have.",
  },
  {
    icon: Briefcase,
    title: "Kanban tracker with interview prep",
    desc: "Track roles from Saved to Offer. The moment you move a card into Interview, you get a focused technical and system-design prep brief tailored to that role.",
  },
  {
    icon: Link2,
    title: "Paste any external job URL",
    desc: "Found a role on Greenhouse, Lever, Ashby, or a startup's careers page? Drop the link in to sanitize, normalize, score, and track it alongside your daily feed.",
  },
  {
    icon: KeyRound,
    title: "Private BYOK & $0/month architecture",
    desc: "Non-AI tools work out of the box at zero cost. Bring your own free Google AI Studio key (encrypted with AES-256-GCM) for unlimited AI analysis without subscriptions.",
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
    desc: "Skip scrolling five tabs. Filter by stack or region, run AI match scores on the roles that catch your eye, and tailor your resume bullets in one click.",
  },
  {
    step: "03",
    title: "Move cards & walk into interviews prepared",
    desc: "Save shortlisted roles to your tracker. Moving a card to Interview generates a concise technical, system-design, and behavioral prep brief.",
  },
];

const TESTIMONIALS = [
  {
    quote:
      "My morning routine used to be 45 minutes of opening the same remote boards and spotting duplicate listings. Now I scan the feed in five minutes and only apply to 80%+ matches.",
    name: "Daniel Brooks",
    role: "Staff Frontend Engineer · React & Next.js",
  },
  {
    quote:
      "The bullet rewriter is the first tool that didn't hallucinate Kubernetes onto my resume. It just tightened the Node.js and TypeScript work I had already shipped.",
    name: "Sana Tariq",
    role: "Senior Full Stack Engineer · MERN & TypeScript",
  },
  {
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
      {/* Section 2: Board Coverage & Trust Strip */}
      <section className="border-y border-slate-800/80 bg-slate-900/30">
        <div className="mx-auto max-w-6xl px-6 py-8">
          <p className="mb-5 text-center text-xs font-medium uppercase tracking-widest text-slate-500">
            Aggregating &amp; importing senior engineering roles from
          </p>
          <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-sm font-semibold text-slate-300">
            {BOARDS.map((board) => (
              <span key={board} className="tracking-tight text-slate-300/90">
                {board}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* Section 3: Feature Bento Grid */}
      <section id="features" className="mx-auto max-w-6xl px-6 py-20">
        <div className="mx-auto mb-12 max-w-2xl text-center space-y-3">
          <p className="text-xs font-semibold uppercase tracking-widest text-indigo-400">
            Built for Working Engineers
          </p>
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Everything you need for a calm, structured job search
          </h2>
          <p className="text-slate-400">
            No cluttered job-board ads, no fake urgency, and no $49/month subscriptions. Just clean
            tooling built around how senior engineers actually evaluate roles.
          </p>
        </div>

        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map((f) => (
            <Card
              key={f.title}
              className="border-slate-800/90 bg-slate-900/50 transition-colors hover:border-indigo-500/40"
            >
              <CardHeader>
                <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/15 text-indigo-400 ring-1 ring-indigo-500/25">
                  <f.icon className="h-5 w-5" />
                </div>
                <CardTitle className="text-base">{f.title}</CardTitle>
                <CardDescription className="leading-relaxed">{f.desc}</CardDescription>
              </CardHeader>
              <CardContent />
            </Card>
          ))}
        </div>
      </section>

      {/* Section 4: How It Works with Editorial Photography */}
      <section id="how-it-works" className="border-y border-slate-800/80 bg-slate-900/25">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-6 py-20 lg:grid-cols-2">
          <div className="space-y-8">
            <div className="space-y-3">
              <p className="text-xs font-semibold uppercase tracking-widest text-indigo-400">
                How It Works
              </p>
              <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
                From resume upload to interview prep in three steps
              </h2>
              <p className="text-slate-400">
                Set up your profile once and let the daily scanner keep fresh, deduplicated roles
                waiting whenever you sit down with your morning coffee.
              </p>
            </div>

            <div className="space-y-6">
              {STEPS.map((s) => (
                <div key={s.step} className="flex gap-4">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-indigo-500/30 bg-indigo-500/10 font-mono text-xs font-bold text-indigo-300">
                    {s.step}
                  </span>
                  <div className="space-y-1">
                    <h3 className="text-base font-semibold text-slate-100">{s.title}</h3>
                    <p className="text-sm leading-relaxed text-slate-400">{s.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="relative">
            <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900 shadow-2xl">
              <img
                src="/images/workflow-desk.webp"
                alt="Developer reviewing a printed resume beside a minimalist keyboard in morning daylight"
                width={1100}
                height={825}
                loading="lazy"
                className="h-auto w-full object-cover"
              />
            </div>
            <div className="mt-4 grid grid-cols-3 gap-3 text-center">
              <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-3">
                <p className="text-lg font-bold text-slate-100">4 Boards</p>
                <p className="text-xs text-slate-400">Auto-deduplicated</p>
              </div>
              <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-3">
                <p className="text-lg font-bold text-emerald-400">$0/mo</p>
                <p className="text-xs text-slate-400">Free-tier native</p>
              </div>
              <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-3">
                <p className="text-lg font-bold text-indigo-300">AES-256</p>
                <p className="text-xs text-slate-400">Encrypted BYOK</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 5: About Preview & Target Engineering Stacks */}
      <section className="mx-auto max-w-6xl px-6 py-20">
        <div className="grid items-center gap-12 lg:grid-cols-2">
          <div className="order-2 overflow-hidden rounded-2xl border border-slate-800 bg-slate-900 shadow-2xl lg:order-1">
            <img
              src="/images/about-studio.webp"
              alt="Two software engineers discussing system architecture in a sunlit studio"
              width={1200}
              height={675}
              loading="lazy"
              className="h-auto w-full object-cover"
            />
          </div>

          <div className="order-1 space-y-6 lg:order-2">
            <p className="text-xs font-semibold uppercase tracking-widest text-indigo-400">
              Why We Built This
            </p>
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Designed by engineers who got tired of noisy job boards
            </h2>
            <p className="text-sm leading-relaxed text-slate-400">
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
                className="inline-flex items-center gap-2 rounded-lg border border-slate-700 px-4 py-2.5 text-sm font-medium text-slate-100 hover:bg-slate-800"
              >
                Read the full story <ArrowRight className="h-4 w-4" />
              </Link>
              <span className="inline-flex items-center gap-1.5 text-xs text-slate-400">
                <ShieldCheck className="h-4 w-4 text-emerald-400" />
                Zero tracking pixels · Open source
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Section 6: Engineer Feedback / Testimonials */}
      <section className="border-y border-slate-800/80 bg-slate-900/25">
        <div className="mx-auto max-w-6xl px-6 py-20">
          <div className="mx-auto mb-12 max-w-2xl text-center space-y-3">
            <p className="text-xs font-semibold uppercase tracking-widest text-indigo-400">
              From the Community
            </p>
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Practical feedback from senior engineers
            </h2>
          </div>

          <div className="grid gap-5 md:grid-cols-3">
            {TESTIMONIALS.map((t) => (
              <Card key={t.name} className="flex flex-col justify-between bg-slate-900/60 p-6">
                <p className="text-sm leading-relaxed text-slate-300">&ldquo;{t.quote}&rdquo;</p>
                <div className="mt-6 border-t border-slate-800 pt-4">
                  <p className="text-sm font-semibold text-slate-100">{t.name}</p>
                  <p className="text-xs text-slate-400">{t.role}</p>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Section 7: Live Capabilities Highlights Strip */}
      <section className="mx-auto max-w-6xl px-6 pt-16">
        <div className="grid gap-4 rounded-2xl border border-slate-800 bg-slate-900/50 p-6 sm:grid-cols-3">
          <div className="flex items-start gap-3">
            <Globe className="mt-0.5 h-5 w-5 shrink-0 text-indigo-400" />
            <div>
              <p className="text-sm font-semibold text-slate-100">Remote Region Filtering</p>
              <p className="text-xs text-slate-400">
                Filter Worldwide, US, EMEA, and APAC listings without guessing time zones.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <BarChart3 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
            <div>
              <p className="text-sm font-semibold text-slate-100">Live Market Insights</p>
              <p className="text-xs text-slate-400">
                See which skills and salary bands are actually trending across scanned boards.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <Bot className="mt-0.5 h-5 w-5 shrink-0 text-sky-400" />
            <div>
              <p className="text-sm font-semibold text-slate-100">SSE Career Coach</p>
              <p className="text-xs text-slate-400">
                Stream resume critiques and system-design prep grounded in your saved profile.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Closing CTA Banner */}
      <section className="mx-auto max-w-6xl px-6 pb-20">
        <div className="rounded-3xl border border-indigo-500/30 bg-gradient-to-br from-indigo-950/60 via-slate-900 to-slate-900 p-8 text-center sm:p-12 space-y-5">
          <div className="inline-flex items-center gap-2 rounded-full border border-indigo-400/30 bg-indigo-500/10 px-3 py-1 text-xs font-medium text-indigo-300">
            <CheckCircle2 className="h-3.5 w-3.5" />
            One-click demo · No credit card required
          </div>
          <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Ready to bring order to your next senior role search?
          </h2>
          <p className="mx-auto max-w-xl text-sm text-slate-300">
            Jump straight into the pre-seeded recruiter demo, create your free account, or reach out
            if you&apos;d like to collaborate.
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Link
              href="/register"
              className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-6 py-3 text-sm font-semibold text-white hover:bg-indigo-500"
            >
              Create Free Account <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/contact"
              className="inline-flex items-center gap-2 rounded-lg border border-slate-700 px-6 py-3 text-sm font-semibold text-slate-200 hover:bg-slate-800"
            >
              Contact Us
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
