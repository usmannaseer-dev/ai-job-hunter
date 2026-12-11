import type { IMatchScore } from "../models/MatchScore.js";

export interface MatchScoreView {
  id: string;
  userId: string;
  jobId: string;
  score: number;
  matchedSkills: string[];
  missingSkills: string[];
  summary: string;
  tailoredPitch: string;
  modelUsed: string;
  createdAt: Date;
}

export function toMatchView(match: IMatchScore): MatchScoreView {
  return {
    id: String(match._id),
    userId: String(match.userId),
    jobId: String(match.jobId),
    score: match.score,
    matchedSkills: match.matchedSkills,
    missingSkills: match.missingSkills,
    summary: match.summary,
    tailoredPitch: match.tailoredPitch,
    modelUsed: match.modelUsed,
    createdAt: match.createdAt,
  };
}
