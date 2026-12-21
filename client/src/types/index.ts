export interface UserProfile {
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
  role?: "user" | "admin";
  hasCustomApiKey?: boolean;
  personalAiKeys?: Array<{ providerId: string; keyMask: string }>;
  aiExternalConsent?: boolean;
  localOnlyAiMode?: boolean;
  aiQuota?: {
    usedToday: number;
    dailyLimit: number;
    isUnlimited: boolean;
  };
  createdAt: string;
}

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

export interface JobDTO {
  id: string;
  source: JobSource;
  externalId: string;
  title: string;
  company: string;
  location: string;
  isRemote: boolean;
  remoteRegion: RemoteRegion;
  isBookmarked?: boolean;
  salaryMin?: number;
  salaryMax?: number;
  salaryText?: string;
  tags: string[];
  description: string;
  url: string;
  alternateUrls?: string[];
  postedAt: string;
  matchScore?: number | null;
}

export interface MatchScoreDTO {
  id: string;
  userId: string;
  jobId: string;
  score: number;
  matchedSkills: string[];
  missingSkills: string[];
  summary: string;
  tailoredPitch: string;
  modelUsed: string;
  createdAt: string;
}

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
  generatedAt: string;
}

export interface ApplicationDTO {
  id: string;
  job: {
    _id: string;
    title: string;
    company: string;
    location: string;
    remoteRegion?: RemoteRegion;
    salaryText?: string;
    url: string;
    source: JobSource;
  };
  status: ApplicationStatus;
  notes: string;
  coverLetter?: string;
  interviewPrep?: InterviewPrepBrief | null;
  recruiterName?: string;
  recruiterEmail?: string;
  reminderNote?: string;
  interviewScheduledAt?: string | null;
  followUpDraft?: string;
  appliedAt?: string;
  nextFollowUpAt?: string;
  updatedAt: string;
}

export interface ChatMessageDTO {
  id: string;
  role: "user" | "assistant";
  content: string;
  jobId?: string | null;
  createdAt?: string;
}

export interface MarketInsightsDTO {
  totalJobs: number;
  bySource: Array<{ source: string; count: number }>;
  topSkills: Array<{ skill: string; count: number }>;
  topCompanies?: Array<{ company: string; count: number }>;
  byRegion?: Array<{ region: string; count: number }>;
  careerGaps?: Array<{ skill: string; demandCount: number; priority: "high" | "medium" | "low" }>;
  salary: {
    avgMinUsd: number;
    avgMaxUsd: number;
    jobsWithSalary: number;
  };
}
