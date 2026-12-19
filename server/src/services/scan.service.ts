import crypto from "node:crypto";
import { logger } from "../config/logger.js";
import { Job } from "../models/Job.js";
import { ScanRun, type IScanRun, type ScanTrigger } from "../models/ScanRun.js";
import { indexJobDocument } from "./rag/indexer.js";
import { arbeitnowAdapter } from "./sources/arbeitnow.js";
import { himalayasAdapter } from "./sources/himalayas.js";
import { jobicyAdapter } from "./sources/jobicy.js";
import {
  listSourceHealth,
  recordSourceFailure,
  recordSourceSuccess,
} from "./sources/registry.js";
import { remoteOkAdapter } from "./sources/remoteok.js";
import { remotiveAdapter } from "./sources/remotive.js";
import { theMuseAdapter } from "./sources/themuse.js";
import {
  extractRemoteRegion,
  type JobSourceAdapter,
  type NormalizedJob,
} from "./sources/types.js";
import { weWorkRemotelyAdapter } from "./sources/weworkremotely.js";

const DEFAULT_ADAPTERS: JobSourceAdapter[] = [
  remotiveAdapter,
  remoteOkAdapter,
  weWorkRemotelyAdapter,
  arbeitnowAdapter,
  jobicyAdapter,
  himalayasAdapter,
  theMuseAdapter,
];

let activeAdapters: JobSourceAdapter[] = DEFAULT_ADAPTERS;

export function setJobSourceAdapters(adapters: JobSourceAdapter[]): void {
  activeAdapters = adapters;
}

export function resetJobSourceAdapters(): void {
  activeAdapters = DEFAULT_ADAPTERS;
}

export function getJobSourcesHealth() {
  return listSourceHealth(activeAdapters);
}

export function computeJobFingerprint(job: Pick<NormalizedJob, "company" | "title">): string {
  const normalized = `${job.company.toLowerCase().trim()}|${job.title.toLowerCase().trim()}`;
  return crypto.createHash("sha256").update(normalized).digest("hex");
}

export async function runJobScan(trigger: ScanTrigger = "manual"): Promise<IScanRun> {
  const run = await ScanRun.create({
    trigger,
    status: "running",
    sourcesChecked: activeAdapters.map((a) => a.name),
    startedAt: new Date(),
  });

  const results = await Promise.allSettled(
    activeAdapters.map(async (adapter) => {
      const started = Date.now();
      try {
        const jobs = await adapter.fetchJobs();
        recordSourceSuccess(adapter, jobs.length, Date.now() - started);
        return jobs;
      } catch (err) {
        recordSourceFailure(adapter, err, Date.now() - started);
        throw err;
      }
    })
  );
  const allJobs: NormalizedJob[] = [];
  const errors: string[] = [];

  results.forEach((res, idx) => {
    const adapterName = activeAdapters[idx]?.name ?? "unknown";
    if (res.status === "fulfilled") {
      allJobs.push(...res.value);
    } else {
      const msg = `${adapterName}: ${res.reason instanceof Error ? res.reason.message : "fetch failed"}`;
      errors.push(msg);
      logger.warn({ adapterName, err: res.reason }, "Job source scan failed");
    }
  });

  let insertedCount = 0;
  let mergedCount = 0;
  let skippedCount = 0;

  for (const item of allJobs) {
    const fingerprint = computeJobFingerprint(item);
    const existing = await Job.findOne({
      $or: [{ fingerprint }, { source: item.source, externalId: item.externalId }],
    });

    if (existing) {
      const hasUrl = existing.url === item.url || existing.alternateUrls.includes(item.url);
      if (!hasUrl) {
        existing.alternateUrls.push(item.url);
        existing.tags = Array.from(new Set([...existing.tags, ...item.tags])).slice(0, 15);
        await existing.save();
        mergedCount++;
      } else {
        skippedCount++;
      }
      continue;
    }

    try {
      const created = await Job.create({
        ...item,
        fingerprint,
        remoteRegion: item.remoteRegion ?? extractRemoteRegion(item.location),
        description: item.description.slice(0, 4000),
      });
      await indexJobDocument(created).catch(() => {
        // fail-soft so job sync never breaks on embedding hiccups
      });
      insertedCount++;
    } catch {
      skippedCount++;
    }
  }

  run.status =
    errors.length === activeAdapters.length && allJobs.length === 0 ? "failed" : "completed";
  run.fetchedCount = allJobs.length;
  run.insertedCount = insertedCount;
  run.mergedCount = mergedCount;
  run.skippedCount = skippedCount;
  run.errorMessages = errors;
  run.finishedAt = new Date();
  await run.save();

  return run;
}
