import mongoose, { Schema, type Document, type Types } from "mongoose";

export interface IMatchScore extends Document {
  userId: Types.ObjectId;
  jobId: Types.ObjectId;
  score: number;
  matchedSkills: string[];
  missingSkills: string[];
  summary: string;
  tailoredPitch: string;
  modelUsed: string;
  createdAt: Date;
  updatedAt: Date;
}

const matchScoreSchema = new Schema<IMatchScore>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    jobId: { type: Schema.Types.ObjectId, ref: "Job", required: true, index: true },
    score: { type: Number, required: true, min: 0, max: 100 },
    matchedSkills: { type: [String], default: [] },
    missingSkills: { type: [String], default: [] },
    summary: { type: String, required: true },
    tailoredPitch: { type: String, default: "" },
    modelUsed: { type: String, required: true },
  },
  { timestamps: true }
);

matchScoreSchema.index({ userId: 1, jobId: 1 }, { unique: true });

export const MatchScore = mongoose.model<IMatchScore>("MatchScore", matchScoreSchema);
