import type { Metadata } from "next";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { Badge } from "@/components/ui/badge";

export const metadata: Metadata = {
  title: "Terms of Service",
  description: "Plain-English terms governing the use of AI Job Hunter.",
};

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-[var(--bg-page)] text-[var(--text-primary)]">
      <SiteHeader />
      <main id="main-content" className="mx-auto max-w-3xl px-6 py-16 space-y-8">
        <header className="space-y-3">
          <Badge variant="warning">Draft · TODO: legal review</Badge>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">
            Terms of Service
          </h1>
          <p className="text-sm text-slate-500">Last updated: December 20, 2026</p>
        </header>

        <section className="space-y-6 text-sm leading-relaxed text-slate-700">
          <div className="space-y-2">
            <h2 className="text-lg font-bold text-slate-900">1. Purpose of the Service</h2>
            <p>
              AI Job Hunter is an open-source career intelligence tool that aggregates publicly
              available remote job listings and provides resume analysis, application tracking, and
              interview preparation aids. We do not guarantee job placement or employer responses.
            </p>
          </div>

          <div className="space-y-2">
            <h2 className="text-lg font-bold text-slate-900">2. Acceptable Use</h2>
            <p>
              You agree not to abuse rate limits, attempt unauthorized access to other accounts, or
              submit unlawful content. When using Bring Your Own Key (BYOK) integrations, you are
              responsible for complying with your chosen AI provider&apos;s terms of service.
            </p>
          </div>

          <div className="space-y-2">
            <h2 className="text-lg font-bold text-slate-900">3. Third-Party Job Listings</h2>
            <p>
              Job descriptions and apply links originate from third-party public job boards and
              company career pages. AI Job Hunter is not responsible for the accuracy, availability,
              or hiring practices of external employers.
            </p>
          </div>

          <div className="space-y-2">
            <h2 className="text-lg font-bold text-slate-900">4. Disclaimer &amp; Liability</h2>
            <p>
              {/* TODO: legal review — verify governing law, arbitration/venue, and warranty disclaimers */}
              <strong>TODO: legal review</strong> — The software is provided &ldquo;as is&rdquo;
              under the MIT License without warranty of any kind. Governing law and limitation of
              liability clauses should be reviewed by qualified counsel before commercial use.
            </p>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
