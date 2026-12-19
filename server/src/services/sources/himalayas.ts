import { stripHtml, type JobSourceAdapter, type NormalizedJob } from "./types.js";

interface HimalayasItem {
  guid?: string;
  title?: string;
  companyName?: string;
  locationRestrictions?: string[];
  minSalary?: number;
  maxSalary?: number;
  currency?: string;
  categories?: string[];
  description?: string;
  excerpt?: string;
  applicationLink?: string;
  pubDate?: number | string;
}

/**
 * Himalayas public remote jobs API (free, attribution required).
 * Verify current terms & rate limits at https://himalayas.app
 */
export const himalayasAdapter: JobSourceAdapter = {
  name: "himalayas",
  displayName: "Himalayas",
  attributionUrl: "https://himalayas.app",
  requiresAttribution: true,
  async fetchJobs(): Promise<NormalizedJob[]> {
    const res = await fetch("https://himalayas.app/jobs/api?limit=40", {
      headers: { "User-Agent": "AI-Job-Hunter/1.0" },
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) throw new Error(`Himalayas HTTP ${res.status}`);
    const data = (await res.json()) as { jobs?: HimalayasItem[] };

    return (data.jobs ?? [])
      .filter((item) => Boolean(item.title && item.companyName && item.applicationLink))
      .map((item, idx) => {
        const min = item.minSalary || undefined;
        const max = item.maxSalary || undefined;
        const loc =
          item.locationRestrictions && item.locationRestrictions.length > 0
            ? item.locationRestrictions.join(", ")
            : "Worldwide";
        const postedAt =
          typeof item.pubDate === "number"
            ? new Date(item.pubDate * 1000)
            : item.pubDate
              ? new Date(item.pubDate)
              : new Date();
        return {
          source: "himalayas",
          externalId: item.guid || `${item.companyName}-${idx}`,
          title: item.title as string,
          company: item.companyName as string,
          location: loc,
          isRemote: true,
          salaryMin: min,
          salaryMax: max,
          salaryText:
            min && max
              ? `${item.currency || "USD"} ${min.toLocaleString()} - ${max.toLocaleString()}`
              : undefined,
          tags: (item.categories ?? []).slice(0, 10),
          description: stripHtml(item.description || item.excerpt || ""),
          url: item.applicationLink as string,
          postedAt,
        };
      });
  },
};
