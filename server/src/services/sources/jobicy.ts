import { stripHtml, type JobSourceAdapter, type NormalizedJob } from "./types.js";

interface JobicyItem {
  id: number | string;
  jobTitle?: string;
  companyName?: string;
  jobGeo?: string;
  annualSalaryMin?: number | string;
  annualSalaryMax?: number | string;
  salaryCurrency?: string;
  jobIndustry?: string[];
  jobDescription?: string;
  jobExcerpt?: string;
  url?: string;
  pubDate?: string;
}

/**
 * Jobicy public remote jobs API (free, attribution required).
 * Verify current rate limits & terms at https://jobicy.com/jobs-rss-feed
 */
export const jobicyAdapter: JobSourceAdapter = {
  name: "jobicy",
  displayName: "Jobicy",
  attributionUrl: "https://jobicy.com",
  requiresAttribution: true,
  async fetchJobs(): Promise<NormalizedJob[]> {
    const res = await fetch("https://jobicy.com/api/v2/remote-jobs?count=40&industry=dev", {
      headers: { "User-Agent": "AI-Job-Hunter/1.0" },
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) throw new Error(`Jobicy HTTP ${res.status}`);
    const data = (await res.json()) as { jobs?: JobicyItem[] };

    return (data.jobs ?? [])
      .filter((item) => Boolean(item.id && item.jobTitle && item.companyName && item.url))
      .map((item) => {
        const min = Number(item.annualSalaryMin ?? 0) || undefined;
        const max = Number(item.annualSalaryMax ?? 0) || undefined;
        const currency = item.salaryCurrency || "USD";
        return {
          source: "jobicy",
          externalId: String(item.id),
          title: item.jobTitle as string,
          company: item.companyName as string,
          location: item.jobGeo || "Remote",
          isRemote: true,
          salaryMin: min,
          salaryMax: max,
          salaryText:
            min && max ? `${currency} ${min.toLocaleString()} - ${max.toLocaleString()}` : undefined,
          tags: (item.jobIndustry ?? ["Software Engineering"]).slice(0, 10),
          description: stripHtml(item.jobDescription || item.jobExcerpt || ""),
          url: item.url as string,
          postedAt: item.pubDate ? new Date(item.pubDate) : new Date(),
        };
      });
  },
};
