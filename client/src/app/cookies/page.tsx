import type { Metadata } from "next";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { Badge } from "@/components/ui/badge";

export const metadata: Metadata = {
  title: "Cookie Policy",
  description: "Essential cookies and local storage used by AI Job Hunter.",
};

export default function CookiesPage() {
  return (
    <div className="min-h-screen bg-[var(--bg-page)] text-[var(--text-primary)]">
      <SiteHeader />
      <main id="main-content" className="mx-auto max-w-3xl px-6 py-16 space-y-8">
        <header className="space-y-3">
          <Badge variant="warning">Draft · TODO: legal review</Badge>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">
            Cookie Policy
          </h1>
          <p className="text-sm text-slate-500">Last updated: December 20, 2026</p>
        </header>

        <section className="space-y-6 text-sm leading-relaxed text-slate-700">
          <div className="space-y-2">
            <h2 className="text-lg font-bold text-slate-900">1. Essential Cookies Only</h2>
            <p>
              AI Job Hunter currently uses strictly necessary first-party cookies for authentication
              (<code>httpOnly</code> access and rotating refresh tokens) and CSRF protection. We do
              not run third-party advertising trackers or cross-site marketing pixels.
            </p>
          </div>

          <div className="space-y-2">
            <h2 className="text-lg font-bold text-slate-900">2. Local Preferences</h2>
            <p>
              Your selected color theme and day/dusk mode preference are stored locally in your
              browser&apos;s <code>localStorage</code> so the interface loads without visual flash.
            </p>
          </div>

          <div className="space-y-2">
            <h2 className="text-lg font-bold text-slate-900">3. Future Analytics</h2>
            <p>
              {/* TODO: legal review — update this section if opt-in privacy-first analytics are enabled in Phase 7 */}
              <strong>TODO: legal review</strong> — If optional, privacy-first analytics are added
              in a future release, they will remain strictly opt-in and configurable from your
              settings.
            </p>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
