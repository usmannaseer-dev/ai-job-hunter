import type { Metadata } from "next";
import Link from "next/link";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { Badge } from "@/components/ui/badge";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "How AI Job Hunter collects, protects, and lets you delete your account and CV data.",
};

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-[var(--bg-page)] text-[var(--text-primary)]">
      <SiteHeader />
      <main id="main-content" className="mx-auto max-w-3xl px-6 py-16 space-y-8">
        <header className="space-y-3">
          <Badge variant="warning">Draft · TODO: legal review</Badge>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-950 sm:text-4xl">
            Privacy Policy
          </h1>
          <p className="text-sm text-slate-500">Last updated: December 20, 2026</p>
        </header>

        <section className="space-y-6 text-sm leading-relaxed text-slate-700">
          <div className="space-y-2">
            <h2 className="text-lg font-bold text-slate-900">1. Information We Store</h2>
            <p>
              When you create an account, we store your name, email address, hashed password,
              optional career preferences, tracked job applications, and any resume file text you
              choose to upload. If you provide personal AI provider API keys, they are encrypted at
              rest with AES-256-GCM and are never returned to the browser.
            </p>
          </div>

          <div className="space-y-2">
            <h2 className="text-lg font-bold text-slate-900">2. CV Privacy &amp; External AI</h2>
            <p>
              By default, uploaded resumes remain local to your account and are never sent to
              third-party AI providers without your explicit consent. You can enable Local-Only CV
              Privacy Mode or revoke external AI consent at any time in{" "}
              <Link href="/dashboard/settings" className="font-semibold text-indigo-600 underline">
                Profile &amp; Settings
              </Link>
              .
            </p>
          </div>

          <div className="space-y-2">
            <h2 className="text-lg font-bold text-slate-900">3. Deletion &amp; Data Control</h2>
            <p>
              You can delete your uploaded CV (including all indexed retrieval chunks) with one
              click, or permanently delete your entire account and all associated data from Settings
              with password confirmation.
            </p>
          </div>

          <div className="space-y-2">
            <h2 className="text-lg font-bold text-slate-900">4. Regional Rights</h2>
            <p>
              {/* TODO: legal review — verify GDPR/CCPA controller details and contact address before public commercial launch */}
              <strong>TODO: legal review</strong> — Formal data-controller entity details and
              jurisdiction-specific GDPR/CCPA request timelines will be finalized prior to any
              commercial offering. For privacy requests today, use the{" "}
              <Link href="/contact" className="font-semibold text-indigo-600 underline">
                Contact page
              </Link>
              .
            </p>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
