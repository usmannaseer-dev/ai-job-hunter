import { stripHtml, type JobSourceAdapter, type NormalizedJob } from "./types.js";

interface ArbeitnowItem {
  slug: string;
  company_name: string;
  title: string;
  description: string;
  remote: boolean;
  url: string;
  tags: string[];
  location: string;
  created_at: number;
}

export const arbeitnowAdapter: JobSourceAdapter = {
  name: "arbeitnow",
  displayName: "Arbeitnow",
  attributionUrl: "https://www.arbeitnow.com",
  requiresAttribution: true,
  async fetchJobs(): Promise<NormalizedJob[]> {
    const res = await fetch("https://www.arbeitnow.com/api/job-board-api", {
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) throw new Error(`Arbeitnow HTTP ${res.status}`);
    const payload = (await res.json()) as { data?: ArbeitnowItem[] };

    return (payload.data ?? []).slice(0, 40).map((item) => ({
      source: "arbeitnow",
      externalId: item.slug,
      title: item.title,
      company: item.company_name,
      location: item.location || (item.remote ? "Remote" : "Europe"),
      isRemote: Boolean(item.remote),
      tags: (item.tags ?? []).slice(0, 12),
      description: stripHtml(item.description ?? ""),
      url: item.url,
      postedAt: item.created_at ? new Date(item.created_at * 1000) : new Date(),
    }));
  },
};
