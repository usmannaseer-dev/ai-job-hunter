import { env } from "../config/env.js";
import type { IUser, UserRole } from "../models/User.js";

export interface UserView {
  id: string;
  email: string;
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
  alertEmailEnabled: boolean;
  alertMinScore: number;
  hasCustomApiKey: boolean;
  aiQuota: {
    usedToday: number;
    dailyLimit: number;
    isUnlimited: boolean;
  };
  createdAt: Date;
}

function getTodayUtc(): string {
  return new Date().toISOString().slice(0, 10);
}

export function toUserView(user: IUser): UserView {
  const today = getTodayUtc();
  const usedToday = user.aiUsageDate === today ? user.aiCallsToday : 0;
  const hasCustomApiKey = Boolean(user.encryptedGeminiApiKey);
  const isUnlimited = user.role === "admin" || hasCustomApiKey;

  return {
    id: String(user._id),
    email: user.email,
    name: user.name,
    role: user.role,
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
    hasCustomApiKey,
    aiQuota: {
      usedToday,
      dailyLimit: env.DAILY_AI_LIMIT,
      isUnlimited,
    },
    createdAt: user.createdAt,
  };
}
