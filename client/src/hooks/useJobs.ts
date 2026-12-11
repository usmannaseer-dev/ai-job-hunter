"use client";

import { useCallback, useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import type { JobDTO, MatchScoreDTO } from "@/types";

export function useJobs(
  filters: { q?: string; source?: string; remoteRegion?: string; remoteOnly?: boolean } = {}
) {
  const [jobs, setJobs] = useState<JobDTO[]>([]);
  const [total, setTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchJobs = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (filters.q) params.set("q", filters.q);
      if (filters.source) params.set("source", filters.source);
      if (filters.remoteRegion) params.set("remoteRegion", filters.remoteRegion);
      if (filters.remoteOnly) params.set("remote", "true");
      const query = params.toString() ? `?${params.toString()}` : "";
      const data = await apiFetch<{ jobs: JobDTO[]; total: number }>(`/jobs${query}`);
      setJobs(data.jobs);
      setTotal(data.total);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load jobs");
    } finally {
      setIsLoading(false);
    }
  }, [filters.q, filters.source, filters.remoteRegion, filters.remoteOnly]);

  useEffect(() => {
    void fetchJobs();
  }, [fetchJobs]);

  const scoreJob = async (jobId: string): Promise<MatchScoreDTO> => {
    const data = await apiFetch<{ match: MatchScoreDTO }>(`/match/${jobId}`, {
      method: "POST",
    });
    setJobs((prev) =>
      prev.map((j) => (j.id === jobId ? { ...j, matchScore: data.match.score } : j))
    );
    return data.match;
  };

  const triggerScan = async () => {
    await apiFetch("/scan/manual", { method: "POST" });
    await fetchJobs();
  };

  const importUrl = async (url: string) => {
    await apiFetch("/jobs/import-url", {
      method: "POST",
      body: JSON.stringify({ url }),
    });
    await fetchJobs();
  };

  return { jobs, total, isLoading, error, refresh: fetchJobs, scoreJob, triggerScan, importUrl };
}
