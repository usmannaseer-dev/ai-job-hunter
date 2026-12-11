"use client";

import { useEffect, useState } from "react";
import { MarketCharts } from "@/components/charts/MarketCharts";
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
        </>
      ) : (
        <p className="text-sm text-slate-400">Loading market insights...</p>
      )}
    </div>
  );
}
