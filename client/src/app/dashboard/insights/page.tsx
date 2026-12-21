"use client";

import { Building2, TrendingUp } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { MarketCharts } from "@/components/charts/MarketCharts";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { apiFetch } from "@/lib/api";
import type { MarketInsightsDTO } from "@/types";

export default function InsightsPage() {
  const [insights, setInsights] = useState<MarketInsightsDTO | null>(null);

  useEffect(() => {
    void apiFetch<MarketInsightsDTO>("/jobs/insights")
      .then(setInsights)
      .catch(() => {});
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Market Intelligence &amp; Insights</h1>
        <p className="text-sm text-slate-400">
          Real-time skill demand, board coverage, and compensation benchmarks.
        </p>
      </div>

      {insights ? (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            <Card className="p-4">
              <p className="text-xs text-slate-400">Total Indexed Roles</p>
              <p className="mt-1 text-2xl font-bold">{insights.totalJobs}</p>
            </Card>
            <Card className="p-4">
              <p className="text-xs text-slate-400">Avg Min Salary</p>
              <p className="mt-1 text-2xl font-bold">
                ${insights.salary.avgMinUsd.toLocaleString()}
              </p>
            </Card>
            <Card className="p-4">
              <p className="text-xs text-slate-400">Avg Max Salary</p>
              <p className="mt-1 text-2xl font-bold">
                ${insights.salary.avgMaxUsd.toLocaleString()}
              </p>
            </Card>
          </div>
          <MarketCharts insights={insights} />

          <div className="grid gap-6 lg:grid-cols-2">
            {/* Career Gap Predictor */}
            <Card className="p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-indigo-600" />
                  <h2 className="text-base font-bold text-slate-900">Career Gap Predictor</h2>
                </div>
                <Link
                  href="/dashboard/ai-studio"
                  className="text-xs font-semibold text-indigo-600 hover:underline"
                >
                  Build Learning Roadmap →
                </Link>
              </div>
              <p className="text-xs text-slate-500">
                High-demand skills appearing across live roles that are not yet in your Career DNA.
              </p>
              {insights.careerGaps && insights.careerGaps.length > 0 ? (
                <div className="space-y-2">
                  {insights.careerGaps.map((gap) => (
                    <div
                      key={gap.skill}
                      className="flex items-center justify-between rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs"
                    >
                      <div>
                        <p className="font-semibold capitalize text-slate-900">{gap.skill}</p>
                        <p className="text-slate-500">
                          Requested in {gap.demandCount} live listings
                        </p>
                      </div>
                      <Badge
                        variant={
                          gap.priority === "high"
                            ? "destructive"
                            : gap.priority === "medium"
                              ? "warning"
                              : "secondary"
                        }
                      >
                        {gap.priority} priority
                      </Badge>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-500">
                  Your verified skills already cover the top in-demand market tags!
                </p>
              )}
            </Card>

            {/* Top Hiring Companies */}
            <Card className="p-6 space-y-4">
              <div className="flex items-center gap-2">
                <Building2 className="h-4 w-4 text-indigo-600" />
                <h2 className="text-base font-bold text-slate-900">Active Hiring Companies</h2>
              </div>
              <p className="text-xs text-slate-500">
                Organizations with the highest volume of open remote listings in your current index.
              </p>
              {insights.topCompanies && insights.topCompanies.length > 0 ? (
                <div className="divide-y divide-slate-200 text-xs">
                  {insights.topCompanies.map((c) => (
                    <div key={c.company} className="flex items-center justify-between py-2.5">
                      <span className="font-semibold text-slate-800">{c.company}</span>
                      <Badge variant="secondary">{c.count} roles</Badge>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-500">
                  Run a job scan from Overview to populate active hiring companies.
                </p>
              )}
            </Card>
          </div>
        </>
      ) : (
        <p className="text-sm text-slate-400">Loading market insights...</p>
      )}
    </div>
  );
}
