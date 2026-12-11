import mongoose, { Schema, type Document } from "mongoose";

export type ScanTrigger = "manual" | "cron" | "github-actions";

export interface IScanRun extends Document {
  trigger: ScanTrigger;
  status: "running" | "completed" | "failed";
  sourcesChecked: string[];
  fetchedCount: number;
  insertedCount: number;
  mergedCount: number;
  skippedCount: number;
  errorMessages: string[];
  startedAt: Date;
  finishedAt?: Date;
}

const scanRunSchema = new Schema<IScanRun>(
  {
    trigger: { type: String, enum: ["manual", "cron", "github-actions"], required: true },
    status: { type: String, enum: ["running", "completed", "failed"], default: "running" },
    sourcesChecked: { type: [String], default: [] },
    fetchedCount: { type: Number, default: 0 },
    insertedCount: { type: Number, default: 0 },
    mergedCount: { type: Number, default: 0 },
    skippedCount: { type: Number, default: 0 },
    errorMessages: { type: [String], default: [] },
    startedAt: { type: Date, default: () => new Date() },
    finishedAt: { type: Date },
  },
  { timestamps: true }
);

// 30-day TTL auto-cleanup on scanRuns
scanRunSchema.index({ startedAt: 1 }, { expireAfterSeconds: 2592000 });

export const ScanRun = mongoose.model<IScanRun>("ScanRun", scanRunSchema);
