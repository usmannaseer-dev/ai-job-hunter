import mongoose, { Schema, type Document, type Types } from "mongoose";
import type { RagSourceType } from "./RagDocument.js";

export interface IRagChunk extends Document {
  ownerId: Types.ObjectId | null;
  documentId: Types.ObjectId;
  sourceType: RagSourceType;
  sourceId: string;
  chunkIndex: number;
  section?: string;
  text: string;
  embedding: number[];
  embeddingModel: string;
  embeddingDim: number;
  tokens: number;
  metadata?: Record<string, string | number | boolean>;
  expiresAt?: Date;
  createdAt: Date;
}

const ragChunkSchema = new Schema<IRagChunk>(
  {
    ownerId: { type: Schema.Types.ObjectId, ref: "User", default: null, index: true },
    documentId: { type: Schema.Types.ObjectId, ref: "RagDocument", required: true, index: true },
    sourceType: {
      type: String,
      enum: ["cv", "job", "kb", "note"],
      required: true,
      index: true,
    },
    sourceId: { type: String, required: true },
    chunkIndex: { type: Number, required: true, min: 0 },
    section: { type: String, maxlength: 120 },
    text: { type: String, required: true, maxlength: 4000 },
    embedding: { type: [Number], required: true },
    embeddingModel: { type: String, required: true, index: true },
    embeddingDim: { type: Number, required: true, min: 1 },
    tokens: { type: Number, required: true, min: 1 },
    metadata: { type: Schema.Types.Mixed },
    expiresAt: { type: Date, index: { expireAfterSeconds: 0 } },
    createdAt: { type: Date, default: Date.now },
  },
  { timestamps: false }
);

ragChunkSchema.index({ ownerId: 1, sourceType: 1, embeddingModel: 1 });
ragChunkSchema.index({ text: "text" });

export const RagChunk = mongoose.model<IRagChunk>("RagChunk", ragChunkSchema);
