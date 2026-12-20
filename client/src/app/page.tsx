import { CheckCircle2 } from "lucide-react";
import { SUPPORTED_BOARD_COUNT } from "@/lib/jobBoards";
import { DemoHeroActions } from "@/components/landing/DemoHeroActions";
import { FaqSection } from "@/components/landing/FaqSection";
import { GsapAnimator } from "@/components/landing/GsapAnimator";
import { InteractivePreview } from "@/components/landing/InteractivePreview";
import { LandingSections } from "@/components/landing/LandingSections";
import { SiteChatWidget } from "@/components/landing/SiteChatWidget";
import { ThemePlayground } from "@/components/landing/ThemePlayground";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { Badge } from "@/components/ui/badge";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://ai-job-hunter-psi-ten.vercel.app";

const HOME_JSON_LD = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: "AI Job Hunter & Career Intelligence Platform",
  applicationCategory: "BusinessApplication",
  operatingSystem: "Web",
  url: SITE_URL,
  offers: {
    "@type": "Offer",
    price: "0",
    priceCurrency: "USD",
  },
  description:
    "Open-source, 100% free-tier remote job discovery, grounded CV tailoring, hybrid RAG search, and Kanban interview prep for Senior Software Engineers.",
};

export default function LandingPage() {
  return (
    <GsapAnimator>
      <div className="min-h-screen bg-[var(--bg)] text-[var(--fg)] transition-colors">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-indigo-600 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white focus:shadow-lg"
        >
          Skip to main content
        </a>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(HOME_JSON_LD) }}
        />
        <SiteHeader />

        <main id="main-content">
          {/* Section 1: Editorial Light Split Hero */}
          <section className="relative overflow-hidden bg-editorial-grid">
            <div className="pointer-events-none absolute inset-x-0 -top-24 mx-auto h-72 max-w-4xl rounded-full bg-indigo-200/40 blur-3xl" />

            <div className="mx-auto grid max-w-6xl items-center gap-12 px-6 py-16 lg:grid-cols-12 lg:py-24">
              <div className="space-y-6 lg:col-span-6">
                <div data-gsap="hero">
                  <Badge>
                    {SUPPORTED_BOARD_COUNT} Remote Job Boards · Honest CV Tailoring · Open Source
                  </Badge>
                </div>

                <h1
                  data-gsap="hero"
                  className="text-4xl font-extrabold tracking-tight text-slate-950 sm:text-5xl lg:leading-[1.08]"
                >
                  AI Job Hunter &amp; Career Intelligence Platform
                </h1>

                <p
                  data-gsap="hero"
                  className="text-base leading-relaxed text-slate-600 sm:text-lg"
                >
                  Find high-signal remote engineering roles faster, see honest match gaps against
                  your real resume, and walk into every interview prepared — without fabricated
                  bullets or duplicate listings.
                </p>

                <div data-gsap="hero" className="flex flex-col items-start">
                  <DemoHeroActions />
                </div>

                <div
                  data-gsap="hero"
                  className="flex flex-wrap gap-x-5 gap-y-2 pt-2 text-xs font-medium text-slate-500"
                >
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                    No fabricated resume bullets
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                    Works with zero paid AI keys
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                    Refreshed daily across {SUPPORTED_BOARD_COUNT} boards
                  </span>
                </div>
              </div>

              <div className="relative lg:col-span-6" data-gsap="hero">
                <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white p-2 shadow-2xl shadow-slate-300/60">
                  <img
                    src="/images/hero-workspace.webp"
                    alt="Sunlit home desk of a senior software engineer with laptop, notebook, and coffee"
                    width={1280}
                    height={720}
                    className="h-auto w-full rounded-2xl object-cover"
                  />
                </div>

                <div
                  data-gsap="float"
                  className="mt-4 flex items-center justify-between rounded-2xl border border-slate-200/90 bg-white/95 px-4 py-3.5 text-xs shadow-xl shadow-slate-900/10 sm:absolute sm:-bottom-6 sm:left-6 sm:right-6 sm:mt-0 sm:backdrop-blur-md"
                >
                  <div>
                    <p className="font-bold text-slate-900">
                      Staff Full Stack Engineer · Remote Worldwide
                    </p>
                    <p className="text-slate-500">Matched: React, Next.js, TypeScript, Node.js</p>
                  </div>
                  <Badge variant="success">94% Fit</Badge>
                </div>
              </div>
            </div>
          </section>

          <LandingSections />
          <InteractivePreview />
          <ThemePlayground />
          <FaqSection />
        </main>

        <SiteFooter />
        <SiteChatWidget />
      </div>
    </GsapAnimator>
  );
}
