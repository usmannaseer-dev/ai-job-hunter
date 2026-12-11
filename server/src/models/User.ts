import mongoose, { Schema, type Document } from "mongoose";

export interface IUser extends Document {
  email: string;
  passwordHash: string;
  name: string;
  headline: string;
  yearsExperience: number;
  skills: string[];
  targetRoles: string[];
  minSalaryUsd: number;
  remoteOnly: boolean;
  resumeText: string;
  resumeFileName?: string;
  alertEmailEnabled: boolean;
  alertMinScore: number;
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<IUser>(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    name: { type: String, required: true, trim: true },
    headline: { type: String, default: "Senior Software Engineer" },
    yearsExperience: { type: Number, default: 5, min: 0 },
    skills: {
      type: [String],
      default: ["React", "Next.js", "Node.js", "TypeScript", "MongoDB"],
    },
    targetRoles: {
      type: [String],
      default: ["Senior Software Engineer", "Full Stack Engineer", "Lead Frontend Engineer"],
    },
    minSalaryUsd: { type: Number, default: 100000, min: 0 },
    remoteOnly: { type: Boolean, default: true },
    resumeText: { type: String, default: "" },
    resumeFileName: { type: String },
    alertEmailEnabled: { type: Boolean, default: false },
    alertMinScore: { type: Number, default: 75, min: 0, max: 100 },
  },
  { timestamps: true }
);

export const User = mongoose.model<IUser>("User", userSchema);
