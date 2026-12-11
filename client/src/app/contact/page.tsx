import { Clock, Github, Mail, MessageSquare } from "lucide-react";
import type { Metadata } from "next";
import { ContactForm } from "@/components/contact/ContactForm";
import { GsapAnimator } from "@/components/landing/GsapAnimator";
import { SiteChatWidget } from "@/components/landing/SiteChatWidget";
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
    <GsapAnimator>
      <div className="min-h-screen bg-[#fafaf9] text-slate-900">
        <SiteHeader />

        <main className="mx-auto max-w-5xl px-6 py-16">
          <div className="mb-12 max-w-2xl space-y-4">
            <div data-gsap="hero">
              <Badge>Contact Us</Badge>
            </div>
            <h1
              data-gsap="hero"
              className="text-4xl font-extrabold tracking-tight text-slate-950 sm:text-5xl"
            >
              Let&apos;s start a real conversation
            </h1>
            <p data-gsap="hero" className="text-base leading-relaxed text-slate-600">
              Hiring for a Senior Full Stack or Frontend Engineer role, need help self-hosting AI
              Job Hunter, or have a feature idea? Send a note below and it goes straight into our
              inbox database.
            </p>
          </div>

          <div className="grid gap-8 lg:grid-cols-12" data-gsap="reveal">
            <div className="space-y-4 lg:col-span-5">
              <Card>
                <CardHeader>
                  <Mail className="mb-1 h-5 w-5 text-indigo-600" />
                  <CardTitle className="text-base">Direct Inquiries</CardTitle>
                  <CardDescription>
                    Use the contact form for hiring, collaboration, or architecture walkthroughs.
                  </CardDescription>
                </CardHeader>
                <CardContent />
              </Card>

              <Card>
                <CardHeader>
                  <Github className="mb-1 h-5 w-5 text-indigo-600" />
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
                    className="text-sm font-semibold text-indigo-600 hover:underline"
                  >
                    github.com/usmannaseer-dev/ai-job-hunter →
                  </a>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <Clock className="mb-1 h-5 w-5 text-emerald-600" />
                  <CardTitle className="text-base">Typical Response Time</CardTitle>
                  <CardDescription>
                    Usually within 24 hours (PKT / UTC+5, overlapping EU &amp; US morning hours).
                  </CardDescription>
                </CardHeader>
                <CardContent />
              </Card>
            </div>

            <Card className="shadow-md lg:col-span-7">
              <CardHeader>
                <div className="flex items-center gap-2">
                  <MessageSquare className="h-5 w-5 text-indigo-600" />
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
        <SiteChatWidget />
      </div>
    </GsapAnimator>
  );
}
