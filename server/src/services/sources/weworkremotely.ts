import Parser from "rss-parser";
import { stripHtml, type JobSourceAdapter, type NormalizedJob } from "./types.js";

const rssParser = new Parser();

export const weWorkRemotelyAdapter: JobSourceAdapter = {
  name: "weworkremotely",
  displayName: "We Work Remotely",
  attributionUrl: "https://weworkremotely.com",
  requiresAttribution: true,
  async fetchJobs(): Promise<NormalizedJob[]> {
    const feed = await rssParser.parseURL(
      "https://weworkremotely.com/categories/remote-programming-jobs.rss"
    );

    return (feed.items ?? [])
      .filter((item) => Boolean(item.title && item.link))
      .slice(0, 40)
      .map((item) => {
        const rawTitle = item.title ?? "";
        const [companyPart, rolePart] = rawTitle.includes(":")
          ? rawTitle.split(":", 2).map((s) => s.trim())
          : ["WeWorkRemotely Company", rawTitle];

        return {
          source: "weworkremotely",
          externalId: item.guid || (item.link as string),
          title: rolePart || rawTitle,
          company: companyPart || "Unknown",
          location: "Remote",
          isRemote: true,
          tags: (item.categories ?? []).slice(0, 10),
          description: stripHtml(item.contentSnippet || item.content || ""),
          url: item.link as string,
          postedAt: item.pubDate ? new Date(item.pubDate) : new Date(),
        };
      });
  },
};
