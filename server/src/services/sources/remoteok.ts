import { stripHtml, type JobSourceAdapter, type NormalizedJob } from "./types.js";

interface RemoteOkItem {
  id?: string | number;
  position?: string;
  company?: string;
  location?: string;
  salary_min?: number;
  salary_max?: number;
  tags?: string[];
  description?: string;
  url?: string;
  date?: string;
}

export const remoteOkAdapter: JobSourceAdapter = {
  name: "remoteok",
  displayName: "RemoteOK",
  attributionUrl: "https://remoteok.com",
  requiresAttribution: true,
  async fetchJobs(): Promise<NormalizedJob[]> {
    const res = await fetch("https://remoteok.com/api", {
      headers: { "User-Agent": "AI-Job-Hunter/1.0" },
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) throw new Error(`RemoteOK HTTP ${res.status}`);
    const rows = (await res.json()) as RemoteOkItem[];

    return rows
      .filter((r) => Boolean(r.id && r.position && r.company && r.url))
      .slice(0, 40)
      .map((item) => ({
        source: "remoteok",
        externalId: String(item.id),
        title: item.position as string,
        company: item.company as string,
        location: item.location || "Remote",
        isRemote: true,
        salaryMin: item.salary_min || undefined,
        salaryMax: item.salary_max || undefined,
        salaryText:
          item.salary_min && item.salary_max
            ? `$${item.salary_min.toLocaleString()} - $${item.salary_max.toLocaleString()}`
            : undefined,
        tags: (item.tags ?? []).slice(0, 12),
        description: stripHtml(item.description ?? ""),
        url: item.url as string,
        postedAt: item.date ? new Date(item.date) : new Date(),
      }));
  },
};
