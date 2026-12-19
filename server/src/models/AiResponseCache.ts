import mongoose, { Schema, type Document } from "mongoose";

export interface IAiResponseCache extends Document {
  cacheKey: string;
  providerId: string;
  modelId: string;
  responseText: string;
  expiresAt: Date;
  createdAt: Date;
}

const aiResponseCacheSchema = new Schema<IAiResponseCache>(
  {
    cacheKey: { type: String, required: true, unique: true },
    providerId: { type: String, required: true },
    modelId: { type: String, required: true },
    responseText: { type: String, required: true, maxlength: 24_000 },
    expiresAt: { type: Date, required: true, index: { expireAfterSeconds: 0 } },
    createdAt: { type: Date, default: Date.now },
  },
  { timestamps: false }
);

export const AiResponseCache = mongoose.model<IAiResponseCache>(
  "AiResponseCache",
  aiResponseCacheSchema
);
