import mongoose, { Schema, type Document, type Types } from "mongoose";

export interface IResumeVersion extends Document {
  userId: Types.ObjectId;
  label: string;
  jobId?: Types.ObjectId;
  jobTitle?: string;
  company?: string;
  summary: string;
  bullets: string[];
  skillsSnapshot: string[];
  citations: string[];
  createdAt: Date;
  updatedAt: Date;
}

const resumeVersionSchema = new Schema<IResumeVersion>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    label: { type: String, required: true, trim: true, maxlength: 140 },
    jobId: { type: Schema.Types.ObjectId, ref: "Job" },
    jobTitle: { type: String, maxlength: 160 },
    company: { type: String, maxlength: 160 },
    summary: { type: String, default: "", maxlength: 1500 },
    bullets: { type: [String], default: [] },
    skillsSnapshot: { type: [String], default: [] },
    citations: { type: [String], default: [] },
  },
  { timestamps: true }
);

resumeVersionSchema.index({ userId: 1, createdAt: -1 });

export const ResumeVersion =
  (mongoose.models.ResumeVersion as mongoose.Model<IResumeVersion> | undefined) ||
  mongoose.model<IResumeVersion>("ResumeVersion", resumeVersionSchema);
