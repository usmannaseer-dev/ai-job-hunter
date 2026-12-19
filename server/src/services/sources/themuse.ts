import { stripHtml, type JobSourceAdapter, type NormalizedJob } from "./types.js";

interface MuseJobItem {
  id?: number | string;
  name?: string;
  company?: { name?: string };
  locations?: Array<{ name?: string }>;
  categories?: Array<{ name?: string }>;
  levels?: Array<{ name?: string }>;
  contents?: string;
  refs?: { landing_page?: string };
  publication_date?: string;
}

/**
 * The Muse public jobs API v2 (free public tier, attribution required).
 * Verify current rate limits & terms at https://www.themuse.com/developers/api/v2
 */
export const theMuseAdapter: JobSourceAdapter = {
  name: "themuse",
  displayName: "The Muse",
  attributionUrl: "https://www.themuse.com",
  requiresAttribution: true,
  async fetchJobs(): Promise<NormalizedJob[]> {
    const res = await fetch(
      "https://www.themuse.com/api/public/jobs?category=Software%20Engineering&page=1",
      {
        headers: { "User-Agent": "AI-Job-Hunter/1.0" },
        signal: AbortSignal.timeout(10_000),
      }
    );
    if (!res.ok) throw new Error(`The Muse HTTP ${res.status}`);
    const data = (await res.json()) as { results?: MuseJobItem[] };

    return (data.results ?? [])
      .filter((item) => Boolean(item.id && item.name && item.company?.name && item.refs?.landing_page))
      .slice(0, 40)
      .map((item) => {
        const loc =
          (item.locations ?? [])
            .map((l) => l.name)
            .filter(Boolean)
            .join(", ") || "Flexible / Remote";
        const isRemote = /remote|flexible|anywhere/i.test(loc);
        const tags = [
          ...(item.categories ?? []).map((c) => c.name || ""),
          ...(item.levels ?? []).map((l) => l.name || ""),
        ]
          .filter(Boolean)
          .slice(0, 10);

        return {
          source: "themuse",
          externalId: String(item.id),
          title: item.name as string,
          company: item.company?.name as string,
          location: loc,
          isRemote,
          tags,
          description: stripHtml(item.contents ?? ""),
          url: item.refs?.landing_page as string,
          postedAt: item.publication_date ? new Date(item.publication_date) : new Date(),
        };
      });
  },
};
