"use client";

import {
  Bookmark,
  CheckCircle2,
  FileText,
  GraduationCap,
  Mail,
  Mic,
  SearchCheck,
  Sparkles,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { apiFetch } from "@/lib/api";

type ToolTab = "ats" | "letter" | "jd" | "mock" | "roadmap" | "analytics" | "clipper";

interface AnalyticsData {
  totalTracked: number;
  submittedCount: number;
  interviewRatePct: number;
  offerRatePct: number;
  funnel: Array<{ stage: string; count: number }>;
}

export default function AiStudioPage() {
  const [tab, setTab] = useState<ToolTab>("ats");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Shared inputs
  const [jobTitle, setJobTitle] = useState("Senior Full Stack Engineer");
  const [company, setCompany] = useState("CloudScale");
  const [jdText, setJdText] = useState("");

  // Tool results
  const [atsRes, setAtsRes] = useState<{
    atsScore: number;
    matchedKeywords: string[];
    missingKeywords: string[];
    recommendations: string[];
  } | null>(null);
  const [letterKind, setLetterKind] = useState<"cover_letter" | "follow_up">("cover_letter");
  const [letterOut, setLetterOut] = useState<string | null>(null);
  const [jdRes, setJdRes] = useState<{
    seniority: string;
    redFlags: string[];
    mustHaveSkills: string[];
    salaryEstimateUsd: string;
    summary: string;
  } | null>(null);
  const [mockQ, setMockQ] = useState(
    "Tell me about a challenging performance or scaling bottleneck you solved in production."
  );
  const [mockA, setMockA] = useState("");
  const [mockRes, setMockRes] = useState<{
    score: number;
    strengths: string[];
    improvements: string[];
    followUpQuestion: string;
  } | null>(null);
  const [targetSkillsText, setTargetSkillsText] = useState("Kubernetes, Go, GraphQL, AWS");
  const [roadmapRes, setRoadmapRes] = useState<{
    totalWeeks: number;
    phases: Array<{ week: number; skill: string; goal: string; milestones: string[] }>;
  } | null>(null);
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);

  useEffect(() => {
    void apiFetch<AnalyticsData>("/ai-tools/analytics")
      .then(setAnalytics)
      .catch(() => null);
  }, []);

  const runTool = async (fn: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await fn();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Tool execution failed");
    } finally {
      setBusy(false);
    }
  };

  const origin =
    typeof window !== "undefined" ? window.location.origin : "https://ai-job-hunter-psi-ten.vercel.app";
  const bookmarkletHref = `javascript:(function(){window.open('${origin}/dashboard/jobs?clip='+encodeURIComponent(location.href),'_blank');})();`;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
          <Sparkles className="h-6 w-6 text-indigo-600" />
          AI Career Studio
        </h1>
        <p className="text-sm text-slate-500">
          Every tool routes through the free-first AI Router and works with zero AI keys.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {(
          [
            ["ats", "ATS Gap Score", SearchCheck],
            ["letter", "Cover Letter & Follow-Up", Mail],
            ["jd", "JD Red-Flag Analyzer", FileText],
            ["mock", "Mock Interview", Mic],
            ["roadmap", "Skill-Gap Roadmap", GraduationCap],
            ["analytics", "Application Funnel", CheckCircle2],
            ["clipper", "Job Clipper", Bookmark],
          ] as const
        ).map(([id, label, Icon]) => (
          <Button
            key={id}
            size="sm"
            variant={tab === id ? "default" : "outline"}
            onClick={() => setTab(id)}
          >
            <Icon className="h-3.5 w-3.5" />
            {label}
          </Button>
        ))}
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-700">
          {error}
        </div>
      )}

      {tab === "ats" && (
        <Card>
          <CardHeader>
            <CardTitle>ATS Keyword Score &amp; Gap Analysis</CardTitle>
            <CardDescription>
              Paste a job description to compare required skills against your profile &amp; CV.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <Input
              value={jobTitle}
              onChange={(e) => setJobTitle(e.target.value)}
              placeholder="Job title"
            />
            <Textarea
              rows={5}
              value={jdText}
              onChange={(e) => setJdText(e.target.value)}
              placeholder="Paste job description (min 20 chars)..."
            />
            <Button
              disabled={busy || jdText.trim().length < 20}
              onClick={() =>
                void runTool(async () => {
                  const res = await apiFetch<NonNullable<typeof atsRes>>("/ai-tools/ats-gap", {
                    method: "POST",
                    body: JSON.stringify({ jobTitle, jobDescription: jdText }),
                  });
                  setAtsRes(res);
                })
              }
            >
              {busy ? "Analyzing..." : "Run ATS Gap Analysis"}
            </Button>
            {atsRes && (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2 text-sm">
                <p className="font-bold text-indigo-700">ATS Keyword Match: {atsRes.atsScore}%</p>
                <div className="flex flex-wrap gap-1.5">
                  {atsRes.matchedKeywords.map((k) => (
                    <Badge key={k} variant="success">
                      ✓ {k}
                    </Badge>
                  ))}
                  {atsRes.missingKeywords.map((k) => (
                    <Badge key={k} variant="warning">
                      Missing: {k}
                    </Badge>
                  ))}
                </div>
                <ul className="list-disc pl-5 text-xs text-slate-600 space-y-1">
                  {atsRes.recommendations.map((r, i) => (
                    <li key={i}>{r}</li>
                  ))}
                </ul>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {tab === "letter" && (
        <Card>
          <CardHeader>
            <CardTitle>Grounded Cover Letter &amp; Follow-Up Generator</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <Input value={jobTitle} onChange={(e) => setJobTitle(e.target.value)} placeholder="Role" />
              <Input value={company} onChange={(e) => setCompany(e.target.value)} placeholder="Company" />
            </div>
            <div className="flex gap-2">
              <Button
                size="sm"
                variant={letterKind === "cover_letter" ? "default" : "outline"}
                onClick={() => setLetterKind("cover_letter")}
              >
                Cover Letter
              </Button>
              <Button
                size="sm"
                variant={letterKind === "follow_up" ? "default" : "outline"}
                onClick={() => setLetterKind("follow_up")}
              >
                Follow-Up Email
              </Button>
            </div>
            <Textarea
              rows={4}
              value={jdText}
              onChange={(e) => setJdText(e.target.value)}
              placeholder="Paste job description..."
            />
            <Button
              disabled={busy || jdText.trim().length < 20}
              onClick={() =>
                void runTool(async () => {
                  const res = await apiFetch<{ content: string }>("/ai-tools/cover-letter", {
                    method: "POST",
                    body: JSON.stringify({
                      jobTitle,
                      company,
                      jobDescription: jdText,
                      kind: letterKind,
                    }),
                  });
                  setLetterOut(res.content);
                })
              }
            >
              {busy ? "Generating..." : "Generate Draft"}
            </Button>
            {letterOut && (
              <pre className="whitespace-pre-wrap rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-800">
                {letterOut}
              </pre>
            )}
          </CardContent>
        </Card>
      )}

      {tab === "jd" && (
        <Card>
          <CardHeader>
            <CardTitle>Job-Description Red-Flag &amp; Salary Analyzer</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <Input value={jobTitle} onChange={(e) => setJobTitle(e.target.value)} placeholder="Role" />
              <Input value={company} onChange={(e) => setCompany(e.target.value)} placeholder="Company" />
            </div>
            <Textarea
              rows={5}
              value={jdText}
              onChange={(e) => setJdText(e.target.value)}
              placeholder="Paste full job description..."
            />
            <Button
              disabled={busy || jdText.trim().length < 20}
              onClick={() =>
                void runTool(async () => {
                  const res = await apiFetch<NonNullable<typeof jdRes>>("/ai-tools/jd-analyze", {
                    method: "POST",
                    body: JSON.stringify({ jobTitle, company, description: jdText }),
                  });
                  setJdRes(res);
                })
              }
            >
              {busy ? "Analyzing..." : "Analyze Job Description"}
            </Button>
            {jdRes && (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2 text-xs">
                <p className="font-semibold text-slate-900">
                  Seniority: {jdRes.seniority} · Salary Band: {jdRes.salaryEstimateUsd}
                </p>
                <p className="text-slate-700">{jdRes.summary}</p>
                {jdRes.redFlags.length > 0 && (
                  <ul className="list-disc pl-4 text-rose-700">
                    {jdRes.redFlags.map((rf, i) => (
                      <li key={i}>{rf}</li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {tab === "mock" && (
        <Card>
          <CardHeader>
            <CardTitle>Mock Interview with Scored Feedback</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Input value={mockQ} onChange={(e) => setMockQ(e.target.value)} />
            <Textarea
              rows={5}
              value={mockA}
              onChange={(e) => setMockA(e.target.value)}
              placeholder="Type your STAR answer (include context, trade-offs, and metrics)..."
            />
            <Button
              disabled={busy || mockA.trim().length < 10}
              onClick={() =>
                void runTool(async () => {
                  const res = await apiFetch<NonNullable<typeof mockRes>>(
                    "/ai-tools/mock-interview",
                    {
                      method: "POST",
                      body: JSON.stringify({ question: mockQ, answer: mockA, roleTitle: jobTitle }),
                    }
                  );
                  setMockRes(res);
                })
              }
            >
              {busy ? "Evaluating..." : "Score My Answer"}
            </Button>
            {mockRes && (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2 text-xs">
                <p className="font-bold text-indigo-700">Score: {mockRes.score}/100</p>
                {mockRes.strengths.length > 0 && (
                  <p className="text-emerald-700">Strengths: {mockRes.strengths.join(" ")}</p>
                )}
                {mockRes.improvements.length > 0 && (
                  <p className="text-amber-700">Improvements: {mockRes.improvements.join(" ")}</p>
                )}
                <p className="font-medium text-slate-800">
                  Follow-up: {mockRes.followUpQuestion}
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {tab === "roadmap" && (
        <Card>
          <CardHeader>
            <CardTitle>Skill-Gap Learning Roadmap</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Input
              value={targetSkillsText}
              onChange={(e) => setTargetSkillsText(e.target.value)}
              placeholder="Comma-separated target skills (e.g. Kubernetes, Go, GraphQL)"
            />
            <Button
              disabled={busy}
              onClick={() =>
                void runTool(async () => {
                  const targetSkills = targetSkillsText
                    .split(",")
                    .map((s) => s.trim())
                    .filter(Boolean);
                  const res = await apiFetch<NonNullable<typeof roadmapRes>>(
                    "/ai-tools/skill-roadmap",
                    {
                      method: "POST",
                      body: JSON.stringify({ targetSkills, weeklyHours: 8 }),
                    }
                  );
                  setRoadmapRes(res);
                })
              }
            >
              Generate Weekly Plan
            </Button>
            {roadmapRes && (
              <div className="space-y-2">
                {roadmapRes.phases.map((p) => (
                  <div
                    key={p.week}
                    className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs space-y-1"
                  >
                    <p className="font-semibold text-slate-900">
                      Week {p.week}: {p.skill} — {p.goal}
                    </p>
                    <ul className="list-disc pl-4 text-slate-600">
                      {p.milestones.map((m, i) => (
                        <li key={i}>{m}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {tab === "analytics" && analytics && (
        <Card>
          <CardHeader>
            <CardTitle>Application Pipeline Analytics</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-4">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <p className="text-xs text-slate-500">Total Tracked</p>
                <p className="text-xl font-bold">{analytics.totalTracked}</p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <p className="text-xs text-slate-500">Submitted</p>
                <p className="text-xl font-bold">{analytics.submittedCount}</p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <p className="text-xs text-slate-500">Interview Rate</p>
                <p className="text-xl font-bold text-indigo-600">{analytics.interviewRatePct}%</p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <p className="text-xs text-slate-500">Offer Rate</p>
                <p className="text-xl font-bold text-emerald-600">{analytics.offerRatePct}%</p>
              </div>
            </div>
            <div className="space-y-2">
              {analytics.funnel.map((row) => (
                <div key={row.stage} className="flex items-center gap-3 text-xs">
                  <span className="w-24 font-medium text-slate-700">{row.stage}</span>
                  <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-indigo-500"
                      style={{
                        width: `${
                          analytics.totalTracked > 0
                            ? Math.max(4, Math.round((row.count / analytics.totalTracked) * 100))
                            : 0
                        }%`,
                      }}
                    />
                  </div>
                  <span className="w-8 text-right font-mono">{row.count}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {tab === "clipper" && (
        <Card>
          <CardHeader>
            <CardTitle>One-Click Job Clipper Bookmarklet</CardTitle>
            <CardDescription>
              Drag this button to your browser&apos;s Bookmarks Bar. While viewing any Greenhouse,
              Lever, Ashby, or company career page, click it to import and score the role in one
              click.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <a
              href={bookmarkletHref}
              onClick={(e) => e.preventDefault()}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700"
            >
              <Bookmark className="h-4 w-4" />
              Clip to AI Job Hunter
            </a>
            <p className="text-xs text-slate-500">
              100% zero-permission bookmarklet — runs only when you click it on a job page, never
              tracks your browsing history.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
