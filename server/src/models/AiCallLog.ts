import mongoose, { Schema, type Document, type Types } from "mongoose";

export type AiCallStatus = "ok" | "error" | "cached";
export type AiErrorClass =
  | "rate_limit"
  | "auth"
  | "timeout"
  | "upstream_5xx"
  | "validation"
  | "unknown";

export interface IAiCallLog extends Document {
  userId?: Types.ObjectId;
  providerId: string;
  modelId: string;
  task: string;
  status: AiCallStatus;
  latencyMs: number;
  inputTokens?: number;
  outputTokens?: number;
  errorClass?: AiErrorClass;
  createdAt: Date;
}

const AI_LOG_TTL_SECONDS = 30 * 24 * 60 * 60; // 30 days (Atlas M0 storage guard)

/**
 * Privacy-safe AI call observability log.
 * NEVER stores prompt text, response text, CV content, or API keys.
 */
const aiCallLogSchema = new Schema<IAiCallLog>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", index: true },
    providerId: { type: String, required: true, index: true },
    modelId: { type: String, required: true },
    task: { type: String, default: "default" },
    status: { type: String, enum: ["ok", "error", "cached"], required: true, index: true },
    latencyMs: { type: Number, required: true, min: 0 },
    inputTokens: { type: Number, min: 0 },
    outputTokens: { type: Number, min: 0 },
    errorClass: {
      type: String,
      enum: ["rate_limit", "auth", "timeout", "upstream_5xx", "validation", "unknown"],
    },
    createdAt: { type: Date, default: Date.now, index: { expireAfterSeconds: AI_LOG_TTL_SECONDS } },
  },
  { timestamps: false }
);

aiCallLogSchema.index({ providerId: 1, createdAt: -1 });

export const AiCallLog = mongoose.model<IAiCallLog>("AiCallLog", aiCallLogSchema);
