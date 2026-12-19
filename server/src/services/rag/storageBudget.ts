import { RagChunk } from "../../models/RagChunk.js";
import { RagDocument } from "../../models/RagDocument.js";

const ATLAS_M0_LIMIT_BYTES = 512 * 1024 * 1024; // 512 MB free tier

export interface RagStorageBudgetReport {
  totalDocuments: number;
  totalChunks: number;
  bySourceType: Array<{
    sourceType: string;
    chunks: number;
    estimatedBytes: number;
  }>;
  estimatedTotalBytes: number;
  estimatedMb: number;
  atlasM0LimitMb: number;
  percentOfAtlasM0: number;
  withinBudget: boolean;
}

/**
 * Estimates RAG vector + text storage footprint against the MongoDB Atlas M0 512 MB cap.
 */
export async function getRagStorageBudgetReport(): Promise<RagStorageBudgetReport> {
  const [totalDocuments, grouped] = await Promise.all([
    RagDocument.countDocuments({}),
    RagChunk.aggregate<{
      _id: string;
      chunks: number;
      totalChars: number;
      totalFloats: number;
    }>([
      {
        $group: {
          _id: "$sourceType",
          chunks: { $sum: 1 },
          totalChars: { $sum: { $strLenCP: "$text" } },
          totalFloats: { $sum: "$embeddingDim" },
        },
      },
      { $sort: { chunks: -1 } },
    ]),
  ]);

  let totalChunks = 0;
  let estimatedTotalBytes = 0;

  const bySourceType = grouped.map((row) => {
    // BSON double array ~8 bytes/element + ~1.2 bytes/char + ~256 bytes overhead per chunk
    const estimatedBytes = Math.round(row.totalFloats * 8 + row.totalChars * 1.2 + row.chunks * 256);
    totalChunks += row.chunks;
    estimatedTotalBytes += estimatedBytes;
    return {
      sourceType: row._id,
      chunks: row.chunks,
      estimatedBytes,
    };
  });

  const estimatedMb = Number((estimatedTotalBytes / (1024 * 1024)).toFixed(3));
  const percentOfAtlasM0 = Number(((estimatedTotalBytes / ATLAS_M0_LIMIT_BYTES) * 100).toFixed(3));

  return {
    totalDocuments,
    totalChunks,
    bySourceType,
    estimatedTotalBytes,
    estimatedMb,
    atlasM0LimitMb: 512,
    percentOfAtlasM0,
    withinBudget: percentOfAtlasM0 < 75,
  };
}
