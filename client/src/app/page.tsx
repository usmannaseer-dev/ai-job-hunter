import { CheckCircle2 } from "lucide-react";
import { DemoHeroActions } from "@/components/landing/DemoHeroActions";
import { FaqSection } from "@/components/landing/FaqSection";
import { LandingSections } from "@/components/landing/LandingSections";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { Badge } from "@/components/ui/badge";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <SiteHeader />

      <main>
        {/* Section 1: Editorial Split Hero */}
        <section className="relative overflow-hidden">
          <div className="pointer-events-none absolute inset-x-0 -top-24 mx-auto h-72 max-w-4xl rounded-full bg-indigo-600/15 blur-3xl" />

          <div className="mx-auto grid max-w-6xl items-center gap-12 px-6 py-16 lg:grid-cols-12 lg:py-24">
            <div className="space-y-6 lg:col-span-6">
              <Badge>Open-Source · Free-Tier Native · Built for Senior Engineers</Badge>

              <h1 className="text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:leading-[1.1]">
                AI Job Hunter &amp; Career Intelligence Platform
              </h1>

              <p className="text-base leading-relaxed text-slate-300 sm:text-lg">
                Stop losing an hour every morning to duplicate remote job listings. Discover,
                score, and track Senior Software Engineer roles across React, Next.js, Node.js,
                TypeScript, MERN, Shopify, and Cloud/AI — all in one quiet workspace.
              </p>

              <div className="flex flex-col items-start">
                <DemoHeroActions />
              </div>

              <div className="flex flex-wrap gap-x-5 gap-y-2 pt-2 text-xs text-slate-400">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                  No credit card required
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                  Bring your own free Gemini key
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                  Daily 06:00 PKT board sync
                </span>
              </div>
            </div>

            <div className="relative lg:col-span-6">
              <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900 shadow-2xl">
                <img
                  src="/images/hero-workspace.webp"
                  alt="Sunlit home desk of a senior software engineer with laptop, notebook, and coffee"
                  width={1280}
                  height={720}
                  className="h-auto w-full object-cover"
                />
              </div>

              <div className="mt-4 flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900/90 px-4 py-3 text-xs shadow-lg sm:absolute sm:-bottom-5 sm:left-5 sm:right-5 sm:mt-0 sm:backdrop-blur-md">
                <div>
                  <p className="font-semibold text-slate-100">
                    Staff Full Stack Engineer · Remote Worldwide
                  </p>
                  <p className="text-slate-400">Matched: React, Next.js, TypeScript, Node.js</p>
                </div>
                <Badge variant="success">94% Fit</Badge>
              </div>
            </div>
          </div>
        </section>

        <LandingSections />
        <FaqSection />
      </main>

      <SiteFooter />
    </div>
  );
}
