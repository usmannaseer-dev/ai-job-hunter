import type { Types } from "mongoose";
import { logger } from "../../config/logger.js";
import type { IJob } from "../../models/Job.js";
import { RagChunk } from "../../models/RagChunk.js";
import { RagDocument, type RagSourceType } from "../../models/RagDocument.js";
import { chunkDocumentText } from "./chunker.js";
import { embedTextsWithChain, type EmbeddingProviderId } from "./embeddings.js";

const JOB_CHUNK_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days

export interface IndexOptions {
  preferredProvider?: EmbeddingProviderId;
  apiKey?: string;
  modelId?: string;
  localOnly?: boolean;
}

async function upsertIndexedDocument(input: {
  ownerId: Types.ObjectId | string | null;
  sourceType: RagSourceType;
  sourceId: string;
  title: string;
  rawText: string;
  maxChunks: number;
  splitOnHeadings: boolean;
  expiresAt?: Date;
  metadata?: Record<string, string | number | boolean>;
  options?: IndexOptions;
}): Promise<{ documentId: string; chunkCount: number; embeddingModel: string; embeddingDim: number }> {
  const chunks = chunkDocumentText(input.rawText, {
    maxChunks: input.maxChunks,
    splitOnHeadings: input.splitOnHeadings,
  });

  if (chunks.length === 0) {
    return { documentId: "", chunkCount: 0, embeddingModel: "", embeddingDim: 0 };
  }

  const embedded = await embedTextsWithChain(
    chunks.map((c) => c.text),
    input.options
  );

  // Remove any prior document/chunks for this exact (ownerId, sourceType, sourceId)
  const existing = await RagDocument.findOne({
    ownerId: input.ownerId,
    sourceType: input.sourceType,
    sourceId: input.sourceId,
  });

  if (existing) {
    await RagChunk.deleteMany({ documentId: existing._id });
    existing.title = input.title.slice(0, 200);
    existing.embeddingModel = embedded.modelId;
    existing.embeddingDim = embedded.dimension;
    existing.chunkCount = chunks.length;
    existing.expiresAt = input.expiresAt;
    await existing.save();

    await RagChunk.insertMany(
      chunks.map((chunk, idx) => ({
        ownerId: input.ownerId,
        documentId: existing._id,
        sourceType: input.sourceType,
        sourceId: input.sourceId,
        chunkIndex: chunk.chunkIndex,
        section: chunk.section,
        text: chunk.text,
        embedding: embedded.vectors[idx],
        embeddingModel: embedded.modelId,
        embeddingDim: embedded.dimension,
        tokens: chunk.tokens,
        metadata: input.metadata,
        expiresAt: input.expiresAt,
      }))
    );

    return {
      documentId: String(existing._id),
      chunkCount: chunks.length,
      embeddingModel: embedded.modelId,
      embeddingDim: embedded.dimension,
    };
  }

  const doc = await RagDocument.create({
    ownerId: input.ownerId,
    sourceType: input.sourceType,
    sourceId: input.sourceId,
    title: input.title.slice(0, 200),
    embeddingModel: embedded.modelId,
    embeddingDim: embedded.dimension,
    chunkCount: chunks.length,
    expiresAt: input.expiresAt,
  });

  await RagChunk.insertMany(
    chunks.map((chunk, idx) => ({
      ownerId: input.ownerId,
      documentId: doc._id,
      sourceType: input.sourceType,
      sourceId: input.sourceId,
      chunkIndex: chunk.chunkIndex,
      section: chunk.section,
      text: chunk.text,
      embedding: embedded.vectors[idx],
      embeddingModel: embedded.modelId,
      embeddingDim: embedded.dimension,
      tokens: chunk.tokens,
      metadata: input.metadata,
      expiresAt: input.expiresAt,
    }))
  );

  return {
    documentId: String(doc._id),
    chunkCount: chunks.length,
    embeddingModel: embedded.modelId,
    embeddingDim: embedded.dimension,
  };
}

export async function indexUserCv(
  userId: Types.ObjectId | string,
  resumeText: string,
  title = "Candidate CV",
  options?: IndexOptions
) {
  return upsertIndexedDocument({
    ownerId: userId,
    sourceType: "cv",
    sourceId: "primary-cv",
    title,
    rawText: resumeText,
    maxChunks: 25,
    splitOnHeadings: true,
    options,
  });
}

export async function deleteUserCvVectors(userId: Types.ObjectId | string): Promise<void> {
  await Promise.all([
    RagChunk.deleteMany({ ownerId: userId, sourceType: "cv" }),
    RagDocument.deleteMany({ ownerId: userId, sourceType: "cv" }),
  ]);
}

export async function deleteAllUserRagVectors(userId: Types.ObjectId | string): Promise<void> {
  await Promise.all([
    RagChunk.deleteMany({ ownerId: userId }),
    RagDocument.deleteMany({ ownerId: userId }),
  ]);
}

export async function indexJobDocument(job: IJob, options?: IndexOptions) {
  const fullText = [
    `${job.title} at ${job.company}`,
    `Location: ${job.location} (${job.remoteRegion})`,
    job.tags.length > 0 ? `Skills: ${job.tags.join(", ")}` : "",
    job.description,
  ]
    .filter(Boolean)
    .join("\n");

  return upsertIndexedDocument({
    ownerId: null,
    sourceType: "job",
    sourceId: String(job._id),
    title: `${job.title} — ${job.company}`,
    rawText: fullText,
    maxChunks: 6,
    splitOnHeadings: false,
    expiresAt: job.isBookmarked ? undefined : new Date(Date.now() + JOB_CHUNK_TTL_MS),
    metadata: {
      company: job.company,
      remoteRegion: job.remoteRegion,
      source: job.source,
    },
    options,
  });
}

export async function indexKnowledgeBaseGuide(input: {
  slug: string;
  title: string;
  markdown: string;
  options?: IndexOptions;
}) {
  return upsertIndexedDocument({
    ownerId: null,
    sourceType: "kb",
    sourceId: input.slug,
    title: input.title,
    rawText: input.markdown,
    maxChunks: 20,
    splitOnHeadings: true,
    metadata: { slug: input.slug },
    options: input.options,
  });
}

/**
 * Re-embeds any RagDocument whose stored embeddingModel differs from targetModelId
 * so vectors from different models/dimensions are never mixed.
 */
export async function reindexStaleDocuments(
  targetModelId: string,
  options?: IndexOptions
): Promise<{ reindexedCount: number }> {
  const staleDocs = await RagDocument.find({ embeddingModel: { $ne: targetModelId } });
  let reindexedCount = 0;

  for (const doc of staleDocs) {
    try {
      const existingChunks = await RagChunk.find({ documentId: doc._id })
        .sort({ chunkIndex: 1 })
        .lean();
      if (existingChunks.length === 0) continue;

      const embedded = await embedTextsWithChain(
        existingChunks.map((c) => c.text),
        { ...options, modelId: targetModelId }
      );

      for (let i = 0; i < existingChunks.length; i++) {
        await RagChunk.updateOne(
          { _id: existingChunks[i]._id },
          {
            $set: {
              embedding: embedded.vectors[i],
              embeddingModel: embedded.modelId,
              embeddingDim: embedded.dimension,
            },
          }
        );
      }

      doc.embeddingModel = embedded.modelId;
      doc.embeddingDim = embedded.dimension;
      await doc.save();
      reindexedCount += 1;
    } catch (err) {
      logger.warn({ err, documentId: String(doc._id) }, "Failed to re-index stale RAG document");
    }
  }

  return { reindexedCount };
}
