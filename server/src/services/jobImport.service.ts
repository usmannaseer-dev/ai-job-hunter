import crypto from "node:crypto";
import { Application } from "../models/Application.js";
import { Job, type IJob } from "../models/Job.js";
import type { IUser } from "../models/User.js";
import { HttpError } from "../utils/HttpError.js";
import { assertPublicResolvedHost, assertSafePublicUrl } from "../utils/ssrf.js";
import { scoreJobForUser } from "./aiMatch.service.js";
import { extractSkillsFromText } from "./resume.service.js";
import { computeJobFingerprint } from "./scan.service.js";
import { extractRemoteRegion, parseSalaryRange, stripHtml } from "./sources/types.js";

export type HtmlPageFetcher = (url: string) => Promise<string>;

const MAX_IMPORT_HTML_BYTES = 1_000_000;

const defaultPageFetcher: HtmlPageFetcher = async (url) => {
  const parsed = assertSafePublicUrl(url);
  await assertPublicResolvedHost(parsed.hostname);

  const res = await fetch(parsed.toString(), {
    headers: { "User-Agent": "AI-Job-Hunter/1.0" },
    redirect: "error",
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw new HttpError(400, `Could not fetch job URL (HTTP ${res.status})`);

  const contentLength = Number(res.headers.get("content-length") ?? 0);
  if (Number.isFinite(contentLength) && contentLength > MAX_IMPORT_HTML_BYTES) {
    throw new HttpError(413, "Job page is too large to import");
  }

  const text = await res.text();
  if (Buffer.byteLength(text, "utf8") > MAX_IMPORT_HTML_BYTES) {
    return text.slice(0, MAX_IMPORT_HTML_BYTES);
  }
  return text;
};

let activePageFetcher: HtmlPageFetcher = defaultPageFetcher;

export function setJobPageFetcher(fetcher: HtmlPageFetcher): void {
  activePageFetcher = fetcher;
}

export function resetJobPageFetcher(): void {
  activePageFetcher = defaultPageFetcher;
}

function extractTitleAndCompany(html: string, url: string): { title: string; company: string } {
  const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);
  const h1Match = html.match(/<h1[^>]*>([^<]+)<\/h1>/i);
  const rawTitle = (h1Match?.[1] || titleMatch?.[1] || "Senior Software Engineer").trim();

  let hostname = "External Company";
  try {
    const parsed = new URL(url);
    hostname = parsed.hostname.replace(/^www\./, "").split(".")[0] || hostname;
  } catch {
    // ignore
  }

  if (rawTitle.includes(" at ")) {
    const [role, comp] = rawTitle.split(" at ");
    return { title: role.trim(), company: comp.trim() || hostname };
  }
  if (rawTitle.includes(" - ")) {
    const [role, comp] = rawTitle.split(" - ");
    return { title: role.trim(), company: comp.trim() || hostname };
  }
  return { title: rawTitle.slice(0, 140), company: hostname };
}

export async function importJobFromUrl(input: {
  user: IUser;
  url: string;
  autoScore?: boolean;
}): Promise<{ job: IJob; applicationId: string; matchScore: number | null }> {
  assertSafePublicUrl(input.url);
  const html = await activePageFetcher(input.url);
  const description = stripHtml(html);
  const { title, company } = extractTitleAndCompany(html, input.url);
  const tags = extractSkillsFromText(description);
  const salary = parseSalaryRange(description);
  const fingerprint = computeJobFingerprint({ company, title });
  const externalId = crypto.createHash("sha256").update(input.url).digest("hex").slice(0, 24);

  let job = await Job.findOne({ fingerprint });
  if (job) {
    if (job.url !== input.url && !job.alternateUrls.includes(input.url)) {
      job.alternateUrls.push(input.url);
    }
    job.isBookmarked = true;
    await job.save();
  } else {
    job = await Job.create({
      source: "imported",
      externalId,
      fingerprint,
      title,
      company,
      location: "Remote",
      isRemote: true,
      remoteRegion: extractRemoteRegion(description),
      isBookmarked: true,
      salaryMin: salary.min,
      salaryMax: salary.max,
      tags,
      description,
      url: input.url,
      postedAt: new Date(),
    });
  }

  let matchScore: number | null = null;
  if (input.autoScore !== false) {
    try {
      const scored = await scoreJobForUser(input.user, String(job._id));
      matchScore = scored.score;
    } catch {
      matchScore = null;
    }
  }

  const app = await Application.findOneAndUpdate(
    { userId: input.user._id, jobId: job._id },
    {
      $setOnInsert: {
        userId: input.user._id,
        jobId: job._id,
        status: "saved",
        notes: `Imported from ${input.url}`,
      },
    },
    { upsert: true, new: true }
  );

  return { job, applicationId: String(app._id), matchScore };
}
