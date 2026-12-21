"use client";

import { Bell, Briefcase, CheckCircle2, Circle, DollarSign, RefreshCw, Sparkles, Target } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { apiFetch } from "@/lib/api";
import type { ApplicationDTO, MarketInsightsDTO, MatchScoreDTO } from "@/types";

interface ReminderItem {
  id: string;
  job?: { title?: string; company?: string };
  status: string;
  reminderNote: string;
  nextFollowUpAt: string | null;
}

export default function DashboardOverviewPage() {
  const [insights, setInsights] = useState<MarketInsightsDTO | null>(null);
  const [matches, setMatches] = useState<MatchScoreDTO[]>([]);
  const [apps, setApps] = useState<ApplicationDTO[]>([]);
  const [reminders, setReminders] = useState<ReminderItem[]>([]);
  const [onboardingDismissed, setOnboardingDismissed] = useState(false);
  const [scanning, setScanning] = useState(false);

  const loadAll = async () => {
    const [ins, m, tr, rem] = await Promise.all([
      apiFetch<MarketInsightsDTO>("/jobs/insights"),
      apiFetch<{ matches: MatchScoreDTO[] }>("/match"),
      apiFetch<{ applications: ApplicationDTO[] }>("/tracker"),
      apiFetch<{ reminders: ReminderItem[] }>("/tracker/reminders").catch(() => ({
        reminders: [],
      })),
    ]);
    setInsights(ins);
    setMatches(m.matches);
    setApps(tr.applications);
    setReminders(rem.reminders);
  };

  useEffect(() => {
    void loadAll().catch(() => {});
  }, []);

  const handleScan = async () => {
    setScanning(true);
    try {
      await apiFetch("/scan/manual", { method: "POST" });
      await loadAll();
    } finally {
      setScanning(false);
    }
  };

  const avgScore =
    matches.length > 0
      ? Math.round(matches.reduce((sum, m) => sum + m.score, 0) / matches.length)
      : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Career Intelligence Overview</h1>
          <p className="text-sm text-slate-400">
            Live remote job discovery, AI match scores, and application pipeline health.
          </p>
        </div>
        <Button onClick={handleScan} disabled={scanning}>
          <RefreshCw className={`h-4 w-4 ${scanning ? "animate-spin" : ""}`} />
          {scanning ? "Scanning Boards..." : "Run Live Scan"}
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Indexed Jobs</span>
            <Briefcase className="h-4 w-4 text-indigo-400" />
          </div>
          <p className="mt-2 text-2xl font-bold">{insights?.totalJobs ?? 0}</p>
        </Card>
        <Card className="p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Avg AI Match Score</span>
            <Sparkles className="h-4 w-4 text-emerald-400" />
          </div>
          <p className="mt-2 text-2xl font-bold">{avgScore}%</p>
        </Card>
        <Card className="p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Tracked Applications</span>
            <Target className="h-4 w-4 text-sky-400" />
          </div>
          <p className="mt-2 text-2xl font-bold">{apps.length}</p>
        </Card>
        <Card className="p-4">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Avg Max Salary</span>
            <DollarSign className="h-4 w-4 text-amber-400" />
          </div>
          <p className="mt-2 text-2xl font-bold">
            ${(insights?.salary.avgMaxUsd ?? 0).toLocaleString()}
          </p>
        </Card>
      </div>

      {!onboardingDismissed && (
        <Card className="p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
            <div>
              <h2 className="text-sm font-bold text-slate-900">Guided Career OS Setup (3 Steps)</h2>
              <p className="text-xs text-slate-500">
                Complete these steps to unlock personalized matching, gap analysis, and grounded CV diffs.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOnboardingDismissed(true)}
              className="text-xs font-medium text-slate-500 hover:underline cursor-pointer"
            >
              Dismiss
            </button>
          </div>
          <div className="grid gap-3 sm:grid-cols-3 text-xs">
            <Link
              href="/dashboard/career-dna"
              className="flex items-center gap-2 rounded-xl border border-slate-200 p-3 hover:border-indigo-300"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0 text-indigo-600" />
              <span>
                <strong>1. Career DNA &amp; CV</strong> — Add verified skills &amp; experience
              </span>
            </Link>
            <Link
              href="/dashboard/jobs"
              className="flex items-center gap-2 rounded-xl border border-slate-200 p-3 hover:border-indigo-300"
            >
              {(insights?.totalJobs ?? 0) > 0 ? (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
              ) : (
                <Circle className="h-4 w-4 shrink-0 text-slate-400" />
              )}
              <span>
                <strong>2. Discover Roles</strong> — {insights?.totalJobs ?? 0} jobs indexed
              </span>
            </Link>
            <Link
              href="/dashboard/tracker"
              className="flex items-center gap-2 rounded-xl border border-slate-200 p-3 hover:border-indigo-300"
            >
              {apps.length > 0 ? (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
              ) : (
                <Circle className="h-4 w-4 shrink-0 text-slate-400" />
              )}
              <span>
                <strong>3. Track &amp; Prep</strong> — {apps.length} applications tracked
              </span>
            </Link>
          </div>
        </Card>
      )}

      {reminders.length > 0 && (
        <Card className="p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <Bell className="h-4 w-4 text-indigo-600" />
              Upcoming Follow-Up Reminders
            </h2>
            <Link href="/dashboard/tracker" className="text-xs font-semibold text-indigo-600 hover:underline">
              Open Tracker →
            </Link>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            {reminders.slice(0, 4).map((r) => (
              <div
                key={r.id}
                className="flex items-center justify-between rounded-xl border border-slate-200 px-3 py-2 text-xs"
              >
                <div className="min-w-0 pr-2">
                  <p className="truncate font-semibold text-slate-900">
                    {r.job?.title ?? "Role"} · {r.job?.company ?? ""}
                  </p>
                  <p className="truncate text-slate-500">{r.reminderNote || "Follow-up scheduled"}</p>
                </div>
                {r.nextFollowUpAt && (
                  <Badge variant="secondary">
                    {new Date(r.nextFollowUpAt).toLocaleDateString()}
                  </Badge>
                )}
              </div>
            ))}
          </div>
        </Card>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Top AI Matches</CardTitle>
            <CardDescription>Highest-scoring Senior Engineer roles for your profile.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {matches.slice(0, 5).map((m) => (
              <div
                key={m.id}
                className="flex items-center justify-between rounded-lg border border-slate-800 p-3 text-sm"
              >
                <div className="min-w-0 pr-3">
                  <p className="truncate font-medium text-slate-200">{m.summary}</p>
                  <p className="truncate text-xs text-slate-400">
                    Matched: {m.matchedSkills.slice(0, 4).join(", ") || "—"}
                  </p>
                </div>
                <Badge variant={m.score >= 80 ? "success" : "default"}>{m.score}%</Badge>
              </div>
            ))}
            {matches.length === 0 && (
              <p className="text-sm text-slate-500">
                No scored jobs yet. Head to{" "}
                <Link href="/dashboard/jobs" className="text-indigo-400 hover:underline">
                  Job Feed
                </Link>{" "}
                to score roles with Gemini AI.
              </p>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Top In-Demand Skills</CardTitle>
            <CardDescription>Most frequent technologies across scanned boards.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            {(insights?.topSkills ?? []).map((item) => (
              <Badge key={item.skill} variant="secondary">
                {item.skill} ({item.count})
              </Badge>
            ))}
            {(insights?.topSkills ?? []).length === 0 && (
              <p className="text-sm text-slate-500">Run a scan to populate market skills.</p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
