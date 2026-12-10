import mongoose, { Schema, type Document, type Types } from "mongoose";
import type { OperationFeature } from "../config/pricing.js";

export interface IUsageLog extends Document {
  userId: Types.ObjectId;
  feature: OperationFeature;
  modelName: string;
  inputTokens: number;
  outputTokens: number;
  creditsUsed: number;
  estimatedCostUsd: number;
  metadata?: Record<string, unknown>;
  createdAt: Date;
}

const usageLogSchema = new Schema<IUsageLog>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    feature: {
      type: String,
      enum: ["chat", "image", "video", "music", "agent", "ads_copy"],
      required: true,
    },
    modelName: { type: String, required: true },
    inputTokens: { type: Number, default: 0 },
    outputTokens: { type: Number, default: 0 },
    creditsUsed: { type: Number, required: true, min: 0 },
    estimatedCostUsd: { type: Number, required: true, min: 0 },
    metadata: { type: Schema.Types.Mixed },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

usageLogSchema.index({ feature: 1, createdAt: -1 });

export const UsageLog = mongoose.model<IUsageLog>("UsageLog", usageLogSchema);
