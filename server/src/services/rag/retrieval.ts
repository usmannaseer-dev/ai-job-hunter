import mongoose from "mongoose";
import { RagChunk } from "../../models/RagChunk.js";
import type { RagSourceType } from "../../models/RagDocument.js";
import { HttpError } from "../../utils/HttpError.js";
import { embedTextsWithChain, type EmbeddingProviderId } from "./embeddings.js";

export interface RetrievedChunk {
  chunkId: string;
  documentId: string;
  ownerId: string | null;
  sourceType: RagSourceType;
  sourceId: string;
  section?: string;
  text: string;
  rrfScore: number;
  vectorScore: number;
  keywordScore: number;
  metadata?: Record<string, string | number | boolean>;
}

export interface HybridRetrieveOptions {
  query: string;
  sourceTypes: RagSourceType[];
  ownerId?: string;
  topK?: number;
  mmrLambda?: number;
  preferredProvider?: EmbeddingProviderId;
  apiKey?: string;
  localOnly?: boolean;
  excludeSourceId?: string;
}

const PRIVATE_TYPES = new Set<RagSourceType>(["cv", "note"]);
const RRF_K = 60;

export function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length === 0 || a.length !== b.length) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom > 0 ? dot / denom : 0;
}

function tokenizeKeywords(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9+#.\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length >= 2);
}

function computeBm25LikeScore(queryTokens: string[], docText: string): number {
  if (queryTokens.length === 0) return 0;
  const docTokens = tokenizeKeywords(docText);
  if (docTokens.length === 0) return 0;

  const freq = new Map<string, number>();
  for (const t of docTokens) {
    freq.set(t, (freq.get(t) ?? 0) + 1);
  }

  const k1 = 1.5;
  const b = 0.75;
  const avgLen = 120;
  let score = 0;

  for (const q of new Set(queryTokens)) {
    const tf = freq.get(q) ?? 0;
    if (tf > 0) {
      const denom = tf + k1 * (1 - b + b * (docTokens.length / avgLen));
      score += (tf * (k1 + 1)) / denom;
    }
  }
  return score;
}

/**
 * Hybrid retrieval (keyword BM25-like + vector cosine similarity merged via RRF,
 * diversified with MMR) with strict per-user ownerId isolation.
 */
export async function hybridRetrieve(options: HybridRetrieveOptions): Promise<RetrievedChunk[]> {
  const topK = Math.min(20, Math.max(1, options.topK ?? 5));
  const mmrLambda = options.mmrLambda ?? 0.72;

  const hasPrivate = options.sourceTypes.some((t) => PRIVATE_TYPES.has(t));
  if (hasPrivate && !options.ownerId) {
    throw new HttpError(400, "ownerId is required when retrieving private CV or note chunks");
  }

  const embedded = await embedTextsWithChain([options.query], {
    preferredProvider: options.preferredProvider,
    apiKey: options.apiKey,
    localOnly: options.localOnly,
  });
  const queryVec = embedded.vectors[0] ?? [];
  const queryTokens = tokenizeKeywords(options.query);

  // Build strict isolation filter: private types MUST match ownerId; public types MUST have ownerId: null
  const orClauses: Array<Record<string, unknown>> = [];
  const privateRequested = options.sourceTypes.filter((t) => PRIVATE_TYPES.has(t));
  const publicRequested = options.sourceTypes.filter((t) => !PRIVATE_TYPES.has(t));

  if (privateRequested.length > 0 && options.ownerId) {
    orClauses.push({
      ownerId: new mongoose.Types.ObjectId(options.ownerId),
      sourceType: { $in: privateRequested },
    });
  }
  if (publicRequested.length > 0) {
    orClauses.push({
      ownerId: null,
      sourceType: { $in: publicRequested },
    });
  }

  if (orClauses.length === 0) return [];

  const filter: Record<string, unknown> = { $or: orClauses };
  if (options.excludeSourceId) {
    filter.sourceId = { $ne: options.excludeSourceId };
  }

  // Cap candidate scan to stay fast on Atlas M0 free tier
  const candidates = await RagChunk.find(filter).sort({ createdAt: -1 }).limit(350).lean();

  if (candidates.length === 0) return [];

  // Score keyword & vector (only compare vectors from matching modelId + dimension)
  const scored = candidates.map((c) => {
    const keywordScore = computeBm25LikeScore(queryTokens, c.text);
    const compatibleVec =
      c.embeddingModel === embedded.modelId && c.embeddingDim === embedded.dimension;
    const vectorScore = compatibleVec ? cosineSimilarity(queryVec, c.embedding) : 0;
    return { chunk: c, keywordScore, vectorScore };
  });

  const byKeyword = [...scored].sort((a, b) => b.keywordScore - a.keywordScore);
  const byVector = [...scored].sort((a, b) => b.vectorScore - a.vectorScore);

  const keywordRank = new Map<string, number>();
  byKeyword.forEach((item, idx) => keywordRank.set(String(item.chunk._id), idx + 1));

  const vectorRank = new Map<string, number>();
  byVector.forEach((item, idx) => vectorRank.set(String(item.chunk._id), idx + 1));

  const pool = scored
    .map((item) => {
      const id = String(item.chunk._id);
      const rK = keywordRank.get(id) ?? scored.length + 1;
      const rV = vectorRank.get(id) ?? scored.length + 1;
      const rrfScore = 1 / (RRF_K + rK) + 1 / (RRF_K + rV);
      return { ...item, rrfScore };
    })
    .sort((a, b) => b.rrfScore - a.rrfScore)
    .slice(0, Math.max(topK * 4, 20));

  // Maximal Marginal Relevance (MMR) selection for diversity
  const selected: typeof pool = [];
  const remaining = [...pool];

  while (selected.length < topK && remaining.length > 0) {
    let bestIdx = 0;
    let bestMmr = -Infinity;

    for (let i = 0; i < remaining.length; i++) {
      const cand = remaining[i];
      let maxSim = 0;
      for (const chosen of selected) {
        if (cand.chunk.embeddingDim === chosen.chunk.embeddingDim) {
          const sim = cosineSimilarity(cand.chunk.embedding, chosen.chunk.embedding);
          if (sim > maxSim) maxSim = sim;
        }
      }
      const mmr = mmrLambda * cand.rrfScore - (1 - mmrLambda) * maxSim * 0.05;
      if (mmr > bestMmr) {
        bestMmr = mmr;
        bestIdx = i;
      }
    }

    selected.push(remaining.splice(bestIdx, 1)[0]);
  }

  return selected.map(({ chunk, rrfScore, vectorScore, keywordScore }) => ({
    chunkId: String(chunk._id),
    documentId: String(chunk.documentId),
    ownerId: chunk.ownerId ? String(chunk.ownerId) : null,
    sourceType: chunk.sourceType,
    sourceId: chunk.sourceId,
    section: chunk.section,
    text: chunk.text,
    rrfScore: Number(rrfScore.toFixed(6)),
    vectorScore: Number(vectorScore.toFixed(4)),
    keywordScore: Number(keywordScore.toFixed(4)),
    metadata: chunk.metadata,
  }));
}
