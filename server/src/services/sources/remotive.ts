import { parseSalaryRange, stripHtml, type JobSourceAdapter, type NormalizedJob } from "./types.js";

interface RemotiveApiJob {
  id: number;
  title: string;
  company_name: string;
  candidate_required_location?: string;
  salary?: string;
  tags?: string[];
  description?: string;
  url: string;
  publication_date?: string;
}

export const remotiveAdapter: JobSourceAdapter = {
  name: "remotive",
  displayName: "Remotive",
  attributionUrl: "https://remotive.com",
  requiresAttribution: true,
  async fetchJobs(): Promise<NormalizedJob[]> {
    const res = await fetch("https://remotive.com/api/remote-jobs?category=software-dev&limit=40", {
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) throw new Error(`Remotive HTTP ${res.status}`);
    const data = (await res.json()) as { jobs?: RemotiveApiJob[] };

    return (data.jobs ?? []).map((item) => {
      const salary = parseSalaryRange(item.salary);
      return {
        source: "remotive",
        externalId: String(item.id),
        title: item.title,
        company: item.company_name,
        location: item.candidate_required_location || "Remote",
        isRemote: true,
        salaryMin: salary.min,
        salaryMax: salary.max,
        salaryText: item.salary || undefined,
        tags: (item.tags ?? []).slice(0, 12),
        description: stripHtml(item.description ?? ""),
        url: item.url,
        postedAt: item.publication_date ? new Date(item.publication_date) : new Date(),
      };
    });
  },
};
