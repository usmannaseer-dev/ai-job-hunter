import type { JobSource, RemoteRegion } from "../../models/Job.js";

export interface NormalizedJob {
  source: JobSource;
  externalId: string;
  title: string;
  company: string;
  location: string;
  isRemote: boolean;
  remoteRegion?: RemoteRegion;
  salaryMin?: number;
  salaryMax?: number;
  salaryText?: string;
  tags: string[];
  description: string;
  url: string;
  postedAt: Date;
}

export interface JobSourceAdapter {
  name: JobSource;
  displayName?: string;
  attributionUrl?: string;
  requiresAttribution?: boolean;
  fetchJobs: () => Promise<NormalizedJob[]>;
}

export interface JobSourceHealth {
  name: JobSource;
  displayName: string;
  attributionUrl: string;
  requiresAttribution: boolean;
  lastRunAt: string | null;
  lastStatus: "idle" | "ok" | "error";
  lastCount: number;
  latencyMs: number | null;
  lastError: string | null;
}

export function stripHtml(input: string): string {
  return input
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 4000);
}

export function extractRemoteRegion(location?: string): RemoteRegion {
  const loc = (location ?? "").toLowerCase();
  if (/\b(usa|united states|us only|north america|americas|canada)\b/.test(loc)) {
    return "US";
  }
  if (/\b(europe|eu|emea|uk|united kingdom|germany|berlin|london|france|spain)\b/.test(loc)) {
    return "EMEA";
  }
  if (/\b(apac|asia|australia|singapore|india|japan|pakistan|philippines)\b/.test(loc)) {
    return "APAC";
  }
  return "Worldwide";
}

export function parseSalaryRange(text?: string): { min?: number; max?: number } {
  if (!text) return {};
  const matches = text.match(/\$?\s?(\d{2,3})[,.]?(\d{3})?\s?[kK]?/g);
  if (!matches) return {};
  const nums = matches
    .map((raw) => {
      const cleaned = raw.replace(/[^0-9kK]/g, "");
      const hasK = cleaned.toLowerCase().endsWith("k");
      const val = Number(cleaned.replace(/[kK]/g, ""));
      if (!Number.isFinite(val)) return 0;
      return hasK || val < 1000 ? val * 1000 : val;
    })
    .filter((n) => n >= 20000 && n <= 1000000);

  if (nums.length === 0) return {};
  return { min: Math.min(...nums), max: Math.max(...nums) };
}
