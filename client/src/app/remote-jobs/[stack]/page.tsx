import { ArrowRight, CheckCircle2, Code2, Globe, Sparkles } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

interface StackGuide {
  slug: string;
  name: string;
  headline: string;
  summary: string;
  salaryBand: string;
  coreSkills: string[];
  interviewTopics: string[];
  resumeTips: string[];
}

const STACK_GUIDES: Record<string, StackGuide> = {
  react: {
    slug: "react",
    name: "React",
    headline: "Remote Senior React Engineer Jobs & Career Playbook",
    summary:
      "Discover deduplicated remote React 19, TypeScript, and Design System engineering roles across 7 live boards with grounded CV tailoring and ATS keyword gap scoring.",
    salaryBand: "$120k – $195k USD (Remote Worldwide / US)",
    coreSkills: ["React 19", "TypeScript", "State Management", "Testing Library", "Core Web Vitals", "Accessibility"],
    interviewTopics: [
      "Concurrent rendering, Suspense boundaries, and avoiding unnecessary re-renders",
      "Accessible component architecture (ARIA, focus management, keyboard navigation)",
      "Client-side caching, optimistic mutations, and bundle code-splitting",
    ],
    resumeTips: [
      "Quantify Lighthouse, LCP, or INP improvements after migrating or optimizing React views.",
      "Highlight ownership of shared UI libraries, strict TypeScript contracts, and automated test coverage.",
    ],
  },
  nextjs: {
    slug: "nextjs",
    name: "Next.js",
    headline: "Remote Senior Next.js App Router Engineer Jobs",
    summary:
      "Track high-signal remote Next.js 15 App Router, Server Components, and Edge middleware roles without sifting through duplicate board postings.",
    salaryBand: "$130k – $205k USD (Remote Worldwide / US)",
    coreSkills: ["Next.js 15", "React Server Components", "TypeScript", "ISR & Caching", "Edge Middleware", "SEO"],
    interviewTopics: [
      "Server vs Client Component boundaries and eliminating data-fetching waterfalls",
      "Caching layers (Route Handlers, CDN revalidation, stale-while-revalidate)",
      "First-party auth proxies, CSP headers, and zero-CLS font/image optimization",
    ],
    resumeTips: [
      "Cite concrete TTFB/LCP reductions from moving heavy client bundles into Server Components.",
      "Document full-stack ownership across API proxies, middleware auth, and programmatic SEO.",
    ],
  },
  nodejs: {
    slug: "nodejs",
    name: "Node.js",
    headline: "Remote Senior Node.js Backend Engineer Jobs",
    summary:
      "Find remote Node.js, Express, REST/GraphQL, and distributed backend engineering roles scored against your real production experience.",
    salaryBand: "$125k – $200k USD (Remote Worldwide / EMEA / US)",
    coreSkills: ["Node.js 22", "Express / Fastify", "TypeScript", "MongoDB / PostgreSQL", "Security & Auth", "Queues"],
    interviewTopics: [
      "Event loop behavior, stream backpressure, and memory leak profiling",
      "Defense-in-depth API security (rate limiting, RBAC, CSRF, SSRF, rotating refresh tokens)",
      "Schema design, compound indexing, TTL storage budgets, and graceful shutdown",
    ],
    resumeTips: [
      "Include p95 latency, throughput, or database storage savings from indexing and caching.",
      "Call out production incident ownership, zero-downtime migrations, and automated integration tests.",
    ],
  },
  typescript: {
    slug: "typescript",
    name: "TypeScript",
    headline: "Remote Senior TypeScript Full-Stack Engineer Jobs",
    summary:
      "Curated remote TypeScript monorepo roles spanning frontend, backend, and end-to-end typed APIs with zero-fabrication resume bullet diffs.",
    salaryBand: "$130k – $210k USD (Remote Worldwide)",
    coreSkills: ["Strict TypeScript", "Zod Runtime Validation", "Monorepos", "Next.js", "Node.js", "Vitest"],
    interviewTopics: [
      "Combining compile-time strict types with runtime Zod boundary validation",
      "Designing shared DTO contracts across frontend and backend workspaces",
      "Discriminated unions, generics, and eliminating unsafe casts",
    ],
    resumeTips: [
      "Show how strict TypeScript + schema validation reduced production runtime regressions.",
      "Emphasize cross-stack delivery speed in shared monorepos.",
    ],
  },
  mern: {
    slug: "mern",
    name: "MERN Stack",
    headline: "Remote Senior MERN Stack Engineer Jobs",
    summary:
      "Explore remote MongoDB, Express, React, and Node.js roles filtered by remote region (Worldwide, US, EMEA, APAC) with built-in Kanban interview prep.",
    salaryBand: "$115k – $185k USD (Remote Worldwide)",
    coreSkills: ["MongoDB Atlas", "Express.js", "React 19", "Node.js", "TypeScript", "Mongoose"],
    interviewTopics: [
      "MongoDB aggregation pipelines, compound indexes, and TTL data lifecycle",
      "MVC layering, service isolation, and clean API presenters",
      "End-to-end authentication with httpOnly cookies and role-based access control",
    ],
    resumeTips: [
      "Demonstrate real-world MongoDB schema design trade-offs (embedding vs referencing, TTL).",
      "Highlight full-lifecycle features shipped from database index to responsive UI.",
    ],
  },
  shopify: {
    slug: "shopify",
    name: "Shopify & Commerce",
    headline: "Remote Senior Shopify & Headless Commerce Engineer Jobs",
    summary:
      "Discover remote Shopify Plus, Hydrogen, Liquid, and headless Next.js commerce engineering roles with instant ATS keyword matching.",
    salaryBand: "$120k – $190k USD (Remote Worldwide / US / EMEA)",
    coreSkills: ["Shopify Plus", "Hydrogen / Remix", "Storefront GraphQL", "Next.js", "Webhooks", "Checkout Extensions"],
    interviewTopics: [
      "Storefront API rate limits, caching strategies, and webhook idempotency",
      "Conversion-focused Core Web Vitals optimization on high-traffic storefronts",
      "Checkout UI extensions, ERP/inventory sync, and multi-currency localization",
    ],
    resumeTips: [
      "Tie engineering changes directly to conversion rate lift, checkout reliability, or page speed.",
      "Detail custom app architecture, GraphQL migrations, and webhook resilience.",
    ],
  },
  "ai-engineer": {
    slug: "ai-engineer",
    name: "AI & RAG Engineering",
    headline: "Remote Senior AI & RAG Systems Engineer Jobs",
    summary:
      "Find remote LLM application, hybrid RAG, evaluation pipeline, and full-stack AI engineering roles with grounded interview prep.",
    salaryBand: "$145k – $240k USD (Remote Worldwide / US)",
    coreSkills: ["Hybrid RAG", "Provider Routing", "Structured JSON Outputs", "Prompt Security", "Evals", "Streaming SSE"],
    interviewTopics: [
      "Hybrid retrieval (BM25 + dense embeddings, RRF, MMR) and per-tenant data isolation",
      "Prompt-injection defense, grounded citations, and hallucination evaluation suites",
      "Multi-provider routing, circuit breakers, response caching, and token budgeting",
    ],
    resumeTips: [
      "Report measurable eval metrics (Recall@5, citation faithfulness, latency, and cost reduction).",
      "Highlight production reliability: fallback chains, caching, and zero-leakage tenant filters.",
    ],
  },
};

export function generateStaticParams() {
  return Object.keys(STACK_GUIDES).map((stack) => ({ stack }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ stack: string }>;
}): Promise<Metadata> {
  const { stack } = await params;
  const guide = STACK_GUIDES[stack];
  if (!guide) {
    return { title: "Remote Engineering Jobs | AI Job Hunter" };
  }
  return {
    title: `${guide.headline} | AI Job Hunter`,
    description: guide.summary,
    openGraph: {
      title: guide.headline,
      description: guide.summary,
      type: "website",
    },
  };
}

export default async function RemoteStackPage({
  params,
}: {
  params: Promise<{ stack: string }>;
}) {
  const { stack } = await params;
  const guide = STACK_GUIDES[stack];
  if (!guide) notFound();

  const otherStacks = Object.values(STACK_GUIDES).filter((s) => s.slug !== guide.slug);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: guide.headline,
    description: guide.summary,
    about: guide.coreSkills,
  };

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--fg)]">
      <SiteHeader />
      <main id="main-content" className="mx-auto max-w-5xl px-6 py-16 space-y-12">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />

        <header className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <Badge>Remote {guide.name} Roles</Badge>
            <Badge variant="success">100% Free · 7 Live Boards</Badge>
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-950 sm:text-5xl">
            {guide.headline}
          </h1>
          <p className="max-w-3xl text-base leading-relaxed text-slate-600">{guide.summary}</p>
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link
              href="/register"
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700"
            >
              Start Tracking {guide.name} Roles Free <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50"
            >
              Try One-Click Live Demo
            </Link>
          </div>
        </header>

        <section className="grid gap-5 md:grid-cols-2">
          <Card className="p-6 space-y-4">
            <div className="flex items-center gap-2 text-indigo-700">
              <Code2 className="h-5 w-5" />
              <h2 className="text-lg font-bold text-slate-900">In-Demand {guide.name} Signals</h2>
            </div>
            <p className="text-xs font-medium text-slate-500">
              Typical Senior Compensation: <strong className="text-slate-800">{guide.salaryBand}</strong>
            </p>
            <div className="flex flex-wrap gap-2">
              {guide.coreSkills.map((skill) => (
                <Badge key={skill} variant="secondary">
                  {skill}
                </Badge>
              ))}
            </div>
          </Card>

          <Card className="p-6 space-y-4">
            <div className="flex items-center gap-2 text-emerald-700">
              <Sparkles className="h-5 w-5" />
              <h2 className="text-lg font-bold text-slate-900">Grounded Resume Checklist</h2>
            </div>
            <ul className="space-y-2.5 text-sm text-slate-600">
              {guide.resumeTips.map((tip) => (
                <li key={tip} className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  <span>{tip}</span>
                </li>
              ))}
            </ul>
          </Card>
        </section>

        <section className="rounded-3xl border border-slate-200 bg-white p-7 space-y-4">
          <div className="flex items-center gap-2 text-indigo-700">
            <Globe className="h-5 w-5" />
            <h2 className="text-xl font-bold text-slate-900">
              Senior {guide.name} Interview Prep Topics
            </h2>
          </div>
          <ul className="space-y-2.5 text-sm text-slate-700">
            {guide.interviewTopics.map((topic) => (
              <li key={topic} className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
                <span>{topic}</span>
              </li>
            ))}
          </ul>
        </section>

        <nav aria-label="Explore other engineering stacks" className="space-y-3">
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500">
            Explore other remote stacks
          </h2>
          <div className="flex flex-wrap gap-2">
            {otherStacks.map((item) => (
              <Link
                key={item.slug}
                href={`/remote-jobs/${item.slug}`}
                className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:border-indigo-300 hover:text-indigo-700"
              >
                Remote {item.name} Jobs →
              </Link>
            ))}
          </div>
        </nav>
      </main>
      <SiteFooter />
    </div>
  );
}
