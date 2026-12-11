import type { IUser } from "../models/User.js";

export interface UserView {
  id: string;
  email: string;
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
}

export function toUserView(user: IUser): UserView {
  return {
    id: String(user._id),
    email: user.email,
    name: user.name,
    headline: user.headline,
    yearsExperience: user.yearsExperience,
    skills: user.skills,
    targetRoles: user.targetRoles,
    minSalaryUsd: user.minSalaryUsd,
    remoteOnly: user.remoteOnly,
    resumeText: user.resumeText,
    resumeFileName: user.resumeFileName,
    alertEmailEnabled: user.alertEmailEnabled,
    alertMinScore: user.alertMinScore,
    createdAt: user.createdAt,
  };
}
