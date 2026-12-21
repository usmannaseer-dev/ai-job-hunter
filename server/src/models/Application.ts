import mongoose, { Schema, type Document, type Types } from "mongoose";

export type ApplicationStatus =
  | "saved"
  | "applied"
  | "screening"
  | "interview"
  | "offer"
  | "rejected";

export interface InterviewPrepBrief {
  summary: string;
  technicalTopics: string[];
  systemDesignPrompts: string[];
  behavioralQuestions: string[];
  generatedAt: Date;
}

export interface IApplication extends Document {
  userId: Types.ObjectId;
  jobId: Types.ObjectId;
  status: ApplicationStatus;
  notes: string;
  coverLetter?: string;
  interviewPrep?: InterviewPrepBrief;
  recruiterName?: string;
  recruiterEmail?: string;
  reminderNote?: string;
  interviewScheduledAt?: Date;
  followUpDraft?: string;
  appliedAt?: Date;
  nextFollowUpAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const interviewPrepSchema = new Schema<InterviewPrepBrief>(
  {
    summary: { type: String, required: true },
    technicalTopics: { type: [String], default: [] },
    systemDesignPrompts: { type: [String], default: [] },
    behavioralQuestions: { type: [String], default: [] },
    generatedAt: { type: Date, default: () => new Date() },
  },
  { _id: false }
);

const applicationSchema = new Schema<IApplication>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    jobId: { type: Schema.Types.ObjectId, ref: "Job", required: true },
    status: {
      type: String,
      enum: ["saved", "applied", "screening", "interview", "offer", "rejected"],
      default: "saved",
      required: true,
    },
    notes: { type: String, default: "" },
    coverLetter: { type: String },
    interviewPrep: { type: interviewPrepSchema },
    recruiterName: { type: String, maxlength: 120 },
    recruiterEmail: { type: String, maxlength: 160 },
    reminderNote: { type: String, maxlength: 500 },
    interviewScheduledAt: { type: Date },
    followUpDraft: { type: String, maxlength: 4000 },
    appliedAt: { type: Date },
    nextFollowUpAt: { type: Date },
  },
  { timestamps: true }
);

applicationSchema.index({ userId: 1, jobId: 1 }, { unique: true });
applicationSchema.index({ userId: 1, status: 1, updatedAt: -1 });

export const Application = mongoose.model<IApplication>("Application", applicationSchema);
