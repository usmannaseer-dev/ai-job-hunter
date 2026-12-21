import mongoose, { Schema, type Document } from "mongoose";

export type UserRole = "user" | "admin";

export interface IPersonalAiKey {
  providerId: string;
  encryptedKey: string;
  keyMask: string;
  updatedAt: Date;
}

export interface ICareerExperience {
  company: string;
  role: string;
  period: string;
  highlights: string[];
}

export interface ICareerProject {
  name: string;
  summary: string;
  techStack: string[];
  url?: string;
}

export interface ICareerEducation {
  institution: string;
  degree: string;
  year?: string;
}

export interface ICareerDna {
  experience: ICareerExperience[];
  projects: ICareerProject[];
  achievements: string[];
  education: ICareerEducation[];
  certifications: string[];
  careerGoals: string;
  preferredRegions: string[];
  workAuthorization: string;
}

export interface IUser extends Document {
  email: string;
  passwordHash: string;
  name: string;
  role: UserRole;
  headline: string;
  yearsExperience: number;
  skills: string[];
  targetRoles: string[];
  minSalaryUsd: number;
  remoteOnly: boolean;
  resumeText: string;
  resumeFileName?: string;
  careerDna?: ICareerDna;
  alertEmailEnabled: boolean;
  alertMinScore: number;
  encryptedGeminiApiKey?: string;
  personalAiKeys: IPersonalAiKey[];
  aiExternalConsent: boolean;
  localOnlyAiMode: boolean;
  aiUsageDate?: string;
  aiCallsToday: number;
  failedLoginAttempts: number;
  lockUntil?: Date;
  tokenVersion: number;
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<IUser>(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    name: { type: String, required: true, trim: true },
    role: { type: String, enum: ["user", "admin"], default: "user", required: true },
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
    careerDna: {
      type: {
        experience: {
          type: [
            {
              company: { type: String, required: true, maxlength: 120 },
              role: { type: String, required: true, maxlength: 120 },
              period: { type: String, default: "", maxlength: 60 },
              highlights: { type: [String], default: [] },
            },
          ],
          default: [],
        },
        projects: {
          type: [
            {
              name: { type: String, required: true, maxlength: 120 },
              summary: { type: String, default: "", maxlength: 500 },
              techStack: { type: [String], default: [] },
              url: { type: String, maxlength: 300 },
            },
          ],
          default: [],
        },
        achievements: { type: [String], default: [] },
        education: {
          type: [
            {
              institution: { type: String, required: true, maxlength: 160 },
              degree: { type: String, required: true, maxlength: 160 },
              year: { type: String, maxlength: 20 },
            },
          ],
          default: [],
        },
        certifications: { type: [String], default: [] },
        careerGoals: { type: String, default: "", maxlength: 1000 },
        preferredRegions: { type: [String], default: ["Worldwide"] },
        workAuthorization: { type: String, default: "", maxlength: 200 },
      },
      default: () => ({
        experience: [],
        projects: [],
        achievements: [],
        education: [],
        certifications: [],
        careerGoals: "",
        preferredRegions: ["Worldwide"],
        workAuthorization: "",
      }),
    },
    alertEmailEnabled: { type: Boolean, default: false },
    alertMinScore: { type: Number, default: 75, min: 0, max: 100 },
    encryptedGeminiApiKey: { type: String },
    personalAiKeys: {
      type: [
        {
          providerId: { type: String, required: true },
          encryptedKey: { type: String, required: true },
          keyMask: { type: String, required: true },
          updatedAt: { type: Date, default: Date.now },
        },
      ],
      default: [],
    },
    aiExternalConsent: { type: Boolean, default: false },
    localOnlyAiMode: { type: Boolean, default: false },
    aiUsageDate: { type: String },
    aiCallsToday: { type: Number, default: 0, min: 0 },
    failedLoginAttempts: { type: Number, default: 0, min: 0 },
    lockUntil: { type: Date },
    tokenVersion: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true }
);

export const User = mongoose.model<IUser>("User", userSchema);
