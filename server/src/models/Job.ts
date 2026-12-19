import mongoose, { Schema, type Document } from "mongoose";

export type JobSource =
  | "remotive"
  | "remoteok"
  | "weworkremotely"
  | "arbeitnow"
  | "jobicy"
  | "himalayas"
  | "themuse"
  | "imported";
export type RemoteRegion = "Worldwide" | "US" | "EMEA" | "APAC";

export interface IJob extends Document {
  source: JobSource;
  externalId: string;
  fingerprint: string;
  title: string;
  company: string;
  location: string;
  isRemote: boolean;
  remoteRegion: RemoteRegion;
  isBookmarked: boolean;
  salaryMin?: number;
  salaryMax?: number;
  salaryText?: string;
  tags: string[];
  description: string;
  url: string;
  alternateUrls: string[];
  postedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const jobSchema = new Schema<IJob>(
  {
    source: {
      type: String,
      enum: [
        "remotive",
        "remoteok",
        "weworkremotely",
        "arbeitnow",
        "jobicy",
        "himalayas",
        "themuse",
        "imported",
      ],
      required: true,
      index: true,
    },
    externalId: { type: String, required: true },
    fingerprint: { type: String, required: true, unique: true },
    title: { type: String, required: true, trim: true, index: true },
    company: { type: String, required: true, trim: true },
    location: { type: String, default: "Remote" },
    isRemote: { type: Boolean, default: true, index: true },
    remoteRegion: {
      type: String,
      enum: ["Worldwide", "US", "EMEA", "APAC"],
      default: "Worldwide",
      index: true,
    },
    isBookmarked: { type: Boolean, default: false },
    salaryMin: { type: Number },
    salaryMax: { type: Number },
    salaryText: { type: String },
    tags: { type: [String], default: [], index: true },
    description: { type: String, default: "", maxlength: 4000 },
    url: { type: String, required: true },
    alternateUrls: { type: [String], default: [] },
    postedAt: { type: Date, default: () => new Date(), index: true },
  },
  { timestamps: true }
);

jobSchema.index({ source: 1, externalId: 1 }, { unique: true });
// 30-day TTL auto-cleanup for unbookmarked jobs to stay well under Atlas M0 512 MB limit
jobSchema.index(
  { createdAt: 1 },
  {
    expireAfterSeconds: 2592000,
    partialFilterExpression: { isBookmarked: false },
  }
);

export const Job = mongoose.model<IJob>("Job", jobSchema);
