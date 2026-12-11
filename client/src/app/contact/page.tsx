import { Clock, Github, Mail, MessageSquare } from "lucide-react";
import type { Metadata } from "next";
import { ContactForm } from "@/components/contact/ContactForm";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Contact Us — AI Job Hunter",
  description: "Get in touch about Senior Software Engineer roles, self-hosting, or feedback.",
};

export default function ContactPage() {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <SiteHeader />

      <main className="mx-auto max-w-5xl px-6 py-16">
        <div className="mb-12 max-w-2xl space-y-4">
          <Badge>Contact Us</Badge>
          <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">
            Let&apos;s start a real conversation
          </h1>
          <p className="text-base leading-relaxed text-slate-400">
            Hiring for a Senior Full Stack or Frontend Engineer role, need help self-hosting AI Job
            Hunter, or have a feature idea? Send a note below and it goes straight into our inbox
            database.
          </p>
        </div>

        <div className="grid gap-8 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-5">
            <Card className="bg-slate-900/50">
              <CardHeader>
                <Mail className="mb-1 h-5 w-5 text-indigo-400" />
                <CardTitle className="text-base">Direct Inquiries</CardTitle>
                <CardDescription>
                  Use the contact form for hiring, collaboration, or architecture walkthroughs.
                </CardDescription>
              </CardHeader>
              <CardContent />
            </Card>

            <Card className="bg-slate-900/50">
              <CardHeader>
                <Github className="mb-1 h-5 w-5 text-indigo-400" />
                <CardTitle className="text-base">Open-Source Repository</CardTitle>
                <CardDescription>
                  Found a bug or want to open a PR? File an issue directly on GitHub.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <a
                  href="https://github.com/usmannaseer-dev/ai-job-hunter"
                  target="_blank"
                  rel="noreferrer"
                  className="text-sm font-medium text-indigo-400 hover:underline"
                >
                  github.com/usmannaseer-dev/ai-job-hunter →
                </a>
              </CardContent>
            </Card>

            <Card className="bg-slate-900/50">
              <CardHeader>
                <Clock className="mb-1 h-5 w-5 text-emerald-400" />
                <CardTitle className="text-base">Typical Response Time</CardTitle>
                <CardDescription>
                  Usually within 24 hours (PKT / UTC+5, overlapping EU &amp; US morning hours).
                </CardDescription>
              </CardHeader>
              <CardContent />
            </Card>
          </div>

          <Card className="bg-slate-900/60 lg:col-span-7">
            <CardHeader>
              <div className="flex items-center gap-2">
                <MessageSquare className="h-5 w-5 text-indigo-400" />
                <CardTitle>Send a message</CardTitle>
              </div>
              <CardDescription>
                Rate-limited and Zod-validated — no third-party trackers or spam.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ContactForm />
            </CardContent>
          </Card>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
