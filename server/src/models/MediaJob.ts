import mongoose, { Schema, type Document, type Types } from "mongoose";

export type MediaType = "image" | "video" | "music";
export type MediaJobStatus = "queued" | "processing" | "completed" | "failed";

export interface IMediaJob extends Document {
  userId: Types.ObjectId;
  type: MediaType;
  prompt: string;
  status: MediaJobStatus;
  modelName: string;
  outputUrl?: string;
  costCredits: number;
  error?: string;
  metadata?: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}

const mediaJobSchema = new Schema<IMediaJob>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    type: { type: String, enum: ["image", "video", "music"], required: true },
    prompt: { type: String, required: true, trim: true },
    status: {
      type: String,
      enum: ["queued", "processing", "completed", "failed"],
      default: "queued",
      required: true,
    },
    modelName: { type: String, required: true },
    outputUrl: { type: String },
    costCredits: { type: Number, required: true, min: 0 },
    error: { type: String },
    metadata: { type: Schema.Types.Mixed },
  },
  { timestamps: true }
);

mediaJobSchema.index({ userId: 1, createdAt: -1 });

export const MediaJob = mongoose.model<IMediaJob>("MediaJob", mediaJobSchema);
