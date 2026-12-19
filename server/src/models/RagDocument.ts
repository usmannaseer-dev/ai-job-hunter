import mongoose, { Schema, type Document, type Types } from "mongoose";

export type RagSourceType = "cv" | "job" | "kb" | "note";

export interface IRagDocument extends Document {
  ownerId: Types.ObjectId | null;
  sourceType: RagSourceType;
  sourceId: string;
  title: string;
  embeddingModel: string;
  embeddingDim: number;
  chunkCount: number;
  expiresAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const ragDocumentSchema = new Schema<IRagDocument>(
  {
    ownerId: { type: Schema.Types.ObjectId, ref: "User", default: null, index: true },
    sourceType: {
      type: String,
      enum: ["cv", "job", "kb", "note"],
      required: true,
      index: true,
    },
    sourceId: { type: String, required: true },
    title: { type: String, required: true, maxlength: 200 },
    embeddingModel: { type: String, required: true },
    embeddingDim: { type: Number, required: true, min: 1 },
    chunkCount: { type: Number, default: 0, min: 0 },
    expiresAt: { type: Date, index: { expireAfterSeconds: 0 } },
  },
  { timestamps: true }
);

ragDocumentSchema.index({ ownerId: 1, sourceType: 1, sourceId: 1 }, { unique: true });

export const RagDocument = mongoose.model<IRagDocument>("RagDocument", ragDocumentSchema);
