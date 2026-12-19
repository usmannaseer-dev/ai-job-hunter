import mongoose from "mongoose";
import { Job } from "../../models/Job.js";
import { HttpError } from "../../utils/HttpError.js";
import { toJobView, type JobView } from "../../views/job.view.js";
import { hybridRetrieve } from "./retrieval.js";

export interface SemanticJobHit {
  job: JobView;
  similarityScore: number;
  rrfScore: number;
  matchedExcerpt: string;
}

async function hydrateJobHits(
  chunks: Awaited<ReturnType<typeof hybridRetrieve>>,
  limit: number
): Promise<SemanticJobHit[]> {
  const bestByJobId = new Map<string, (typeof chunks)[number]>();
  for (const chunk of chunks) {
    if (!mongoose.Types.ObjectId.isValid(chunk.sourceId)) continue;
    if (!bestByJobId.has(chunk.sourceId)) {
      bestByJobId.set(chunk.sourceId, chunk);
    }
  }

  const orderedIds = Array.from(bestByJobId.keys()).slice(0, limit);
  if (orderedIds.length === 0) return [];

  const docs = await Job.find({ _id: { $in: orderedIds } });
  const docMap = new Map(docs.map((d) => [String(d._id), d]));

  const results: SemanticJobHit[] = [];
  for (const id of orderedIds) {
    const job = docMap.get(id);
    const chunk = bestByJobId.get(id);
    if (!job || !chunk) continue;
    results.push({
      job: toJobView(job),
      similarityScore: chunk.vectorScore,
      rrfScore: chunk.rrfScore,
      matchedExcerpt: chunk.text.slice(0, 220),
    });
  }

  return results;
}

export async function semanticSearchJobs(query: string, limit = 10): Promise<SemanticJobHit[]> {
  const safeLimit = Math.min(25, Math.max(1, limit));
  const chunks = await hybridRetrieve({
    query,
    sourceTypes: ["job"],
    topK: safeLimit * 2,
    localOnly: true,
  });
  return hydrateJobHits(chunks, safeLimit);
}

export async function findSimilarJobs(jobId: string, limit = 5): Promise<SemanticJobHit[]> {
  const job = await Job.findById(jobId);
  if (!job) throw new HttpError(404, "Job not found");

  const query = [job.title, job.tags.join(" "), job.description.slice(0, 600)]
    .filter(Boolean)
    .join(" ");

  const safeLimit = Math.min(15, Math.max(1, limit));
  const chunks = await hybridRetrieve({
    query,
    sourceTypes: ["job"],
    excludeSourceId: String(job._id),
    topK: safeLimit * 2,
    localOnly: true,
  });
  return hydrateJobHits(chunks, safeLimit);
}
