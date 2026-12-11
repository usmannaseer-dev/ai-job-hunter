"use client";

import { ChevronDown } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";

const FAQS = [
  {
    q: "Is AI Job Hunter genuinely free to run and use?",
    a: "Yes. Every piece of the stack runs on permanent free tiers — Vercel Hobby, Render Free, MongoDB Atlas M0 (512 MB with 30-day automatic TTL cleanup), public remote job boards, and GitHub Actions. There are no paywalls, Stripe plans, or hidden subscriptions.",
  },
  {
    q: "How does Bring Your Own Key (BYOK) work for Gemini AI?",
    a: "Non-AI features (job scanning, deduplication, region filters, PDF skill extraction, Kanban tracking, and market charts) work out of the box with zero API keys. For AI match scoring, ATS bullet rewrites, and Career Coach chat, you can paste your own free Google AI Studio key in Profile & Settings. It is encrypted with AES-256-GCM and never shared.",
  },
  {
    q: "Will the ATS bullet rewriter make up fake experience?",
    a: "No. The prompt explicitly constrains rewrites to your existing skills and resume text — tightening verbs, surfacing measurable impact, and aligning phrasing to the job description without inventing technologies you haven't used.",
  },
  {
    q: "Which job boards and external links are supported?",
    a: "The automated scanner pulls daily from Remotive, RemoteOK, We Work Remotely RSS, and Arbeitnow, merging duplicate listings by company + title. You can also paste any public Greenhouse, Lever, Ashby, or company careers URL into the External Job URL Importer.",
  },
  {
    q: "Can I filter strictly by remote time zone or region?",
    a: "Yes. Every job is normalized into Worldwide, US, EMEA, or APAC during ingestion so you don't waste time opening US-only roles when you're hiring or applying globally.",
  },
  {
    q: "Can I self-host this codebase for my own job search?",
    a: "Absolutely. Clone the GitHub repo, point server/.env to your own MongoDB Atlas M0 cluster and Google AI Studio key, and deploy in under 10 minutes. Zero personal credentials are committed in the repository.",
  },
];

export function FaqSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section id="faq" className="mx-auto max-w-4xl px-6 py-20" data-gsap="reveal">
      <div className="mb-10 text-center space-y-3">
        <p className="text-xs font-semibold uppercase tracking-widest text-indigo-600">
          Common Questions
        </p>
        <h2 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
          Straight answers before you dive in
        </h2>
        <p className="text-slate-600">
          Everything you need to know about privacy, free-tier limits, and bringing your own key.
        </p>
      </div>

      <div className="divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white shadow-sm">
        {FAQS.map((item, idx) => {
          const isOpen = openIndex === idx;
          return (
            <div key={item.q} className="p-5 sm:p-6">
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setOpenIndex(isOpen ? null : idx)}
                className="flex w-full items-center justify-between gap-4 text-left cursor-pointer"
              >
                <span className="text-base font-semibold text-slate-900">{item.q}</span>
                <ChevronDown
                  className={cn(
                    "h-5 w-5 shrink-0 text-slate-400 transition-transform duration-200",
                    isOpen && "rotate-180 text-indigo-600"
                  )}
                />
              </button>
              {isOpen && (
                <p className="mt-3 text-sm leading-relaxed text-slate-600">{item.a}</p>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
