"use client";

import {
  CheckCircle2,
  Cpu,
  Database,
  KeyRound,
  Lock,
  Radio,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

interface HealthStatus {
  status: string;
  db?: string;
}

const FREE_PROVIDERS = [
  { name: "Local Rule-Based Engine", tier: "Default · Zero Keys", status: "Always Available" },
  { name: "Google Gemini (AI Studio)", tier: "Free Tier / BYOK", status: "Router Supported" },
  { name: "Groq Cloud", tier: "Free Tier / BYOK", status: "Router Supported" },
  { name: "OpenRouter (:free only)", tier: "Free Tier Enforced", status: "Router Supported" },
  { name: "Cloudflare Workers AI", tier: "Free Tier / BYOK", status: "Router Supported" },
  { name: "Hugging Face Inference", tier: "Free Tier / BYOK", status: "Router Supported" },
];

const PAID_ADAPTERS = [
  { name: "OpenAI", note: "Code-only adapter — disabled by default unless you supply your own key." },
  { name: "Anthropic Claude", note: "Code-only adapter — disabled by default unless you supply your own key." },
  { name: "Cohere / Voyage Embeddings", note: "Optional embedding adapters — disabled by default; local embeddings run first." },
];

export default function AiTransparencyPage() {
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    let active = true;
    fetch("/api/health", { credentials: "include" })
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error("unreachable"))))
      .then((data: HealthStatus) => {
        if (active) setHealth(data);
      })
      .catch(() => {
        if (active) setHealth({ status: "offline" });
      })
      .finally(() => {
        if (active) setChecking(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const isOnline = health?.status === "ok";

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--fg)]">
      <SiteHeader />
      <main id="main-content" className="mx-auto max-w-5xl px-6 py-16 space-y-12">
        <header className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <Badge>AI Transparency &amp; Architecture</Badge>
            <Badge variant={isOnline ? "success" : "secondary"}>
              <Radio className="mr-1 h-3 w-3" />
              {checking
                ? "Checking Router Status..."
                : isOnline
                  ? `API & Router Online (DB: ${health?.db ?? "ok"})`
                  : "Local Zero-Key Mode Active"}
            </Badge>
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-950 sm:text-5xl">
            How AI, RAG, and Your CV Data Work Here
          </h1>
          <p className="max-w-3xl text-base leading-relaxed text-slate-600">
            AI Job Hunter is built 100% free-first and transparent by design. Every core workflow
            runs with zero API keys, external providers require explicit consent before seeing CV
            text, and every AI response is grounded in cited chunks rather than fabricated skills.
          </p>
        </header>

        <section className="grid gap-5 md:grid-cols-3">
          <Card className="p-6 space-y-3">
            <ShieldCheck className="h-6 w-6 text-emerald-600" />
            <h2 className="text-base font-bold text-slate-900">Explicit CV Consent Gate</h2>
            <p className="text-sm text-slate-600">
              By default, uploaded CVs stay strictly local. Sending CV text to an external LLM
              requires explicit opt-in inside Settings or the Dashboard privacy banner.
            </p>
          </Card>

          <Card className="p-6 space-y-3">
            <Database className="h-6 w-6 text-indigo-600" />
            <h2 className="text-base font-bold text-slate-900">Per-User RAG Isolation</h2>
            <p className="text-sm text-slate-600">
              Every indexed CV chunk is scoped by <code>ownerId</code> and tested for 0% cross-user
              leakage. Deleting your CV removes all vectors immediately.
            </p>
          </Card>

          <Card className="p-6 space-y-3">
            <Lock className="h-6 w-6 text-amber-600" />
            <h2 className="text-base font-bold text-slate-900">AES-256-GCM BYOK Vault</h2>
            <p className="text-sm text-slate-600">
              Personal API keys are encrypted at rest with AES-256-GCM, never returned to the
              browser, and never written to logs or Git.
            </p>
          </Card>
        </section>

        <section className="grid gap-6 lg:grid-cols-2">
          <Card className="p-6 space-y-4">
            <div className="flex items-center gap-2 text-indigo-700">
              <Cpu className="h-5 w-5" />
              <h2 className="text-lg font-bold text-slate-900">Free-First Provider Chain</h2>
            </div>
            <div className="divide-y divide-slate-200 text-sm">
              {FREE_PROVIDERS.map((p) => (
                <div key={p.name} className="flex items-center justify-between py-2.5 gap-3">
                  <div>
                    <p className="font-semibold text-slate-900">{p.name}</p>
                    <p className="text-xs text-slate-500">{p.tier}</p>
                  </div>
                  <Badge variant="success">{p.status}</Badge>
                </div>
              ))}
            </div>
          </Card>

          <Card className="p-6 space-y-4">
            <div className="flex items-center gap-2 text-slate-800">
              <KeyRound className="h-5 w-5" />
              <h2 className="text-lg font-bold text-slate-900">Optional Paid Adapters (Disabled)</h2>
            </div>
            <p className="text-xs text-slate-600">
              Paid providers ship as code-only adapters with zero keys in the repository and remain
              completely disabled unless an admin or user adds their own key.
            </p>
            <ul className="space-y-3 text-sm text-slate-700">
              {PAID_ADAPTERS.map((p) => (
                <li key={p.name} className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                  <p className="font-semibold text-slate-900">{p.name}</p>
                  <p className="text-xs text-slate-600">{p.note}</p>
                </li>
              ))}
            </ul>
          </Card>
        </section>

        <section className="rounded-3xl border border-indigo-200 bg-indigo-50/40 p-7 space-y-4">
          <div className="flex items-center gap-2 text-indigo-700">
            <Sparkles className="h-5 w-5" />
            <h2 className="text-lg font-bold text-slate-900">Prompt-Injection &amp; Grounding Guarantees</h2>
          </div>
          <ul className="grid gap-3 sm:grid-cols-2 text-sm text-slate-700">
            <li className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              <span>Job descriptions and CV chunks are sanitized and wrapped in untrusted XML delimiters.</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              <span>Resume tailoring returns Original vs Tailored diffs with <code>[chunkId]</code> citations.</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              <span>AI call logs store latency, status, and provider only — never raw prompts or API keys.</span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              <span>Automated Vitest evals verify Recall@5, groundedness, prompt-injection defense, and IDOR isolation.</span>
            </li>
          </ul>
          <div className="pt-2">
            <Link
              href="/dashboard/settings"
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              Manage Your AI Keys &amp; Privacy Settings
            </Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
