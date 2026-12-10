export type PlanId = "free" | "starter" | "pro";

export interface PricingPlan {
  id: PlanId;
  name: string;
  priceMonthlyUsd: number;
  monthlyCredits: number;
  description: string;
}

export const PRICING_PLANS: Record<PlanId, PricingPlan> = {
  free: {
    id: "free",
    name: "Free",
    priceMonthlyUsd: 0,
    monthlyCredits: 100,
    description: "Explore Gemini chat and studio with starter credits.",
  },
  starter: {
    id: "starter",
    name: "Starter",
    priceMonthlyUsd: 20,
    monthlyCredits: 2000,
    description: "For builders using AI chat, media generation, and browser tasks.",
  },
  pro: {
    id: "pro",
    name: "Pro",
    priceMonthlyUsd: 100,
    monthlyCredits: 12000,
    description: "Full power across Veo, Lyria, Browser Agent, and Google Ads.",
  },
};

export type OperationFeature = "chat" | "image" | "video" | "music" | "agent" | "ads_copy";

export interface OperationCost {
  credits: number;
  estimatedCostUsd: number;
}

export const OPERATION_COSTS: Record<OperationFeature, OperationCost> = {
  chat: { credits: 2, estimatedCostUsd: 0.002 },
  image: { credits: 15, estimatedCostUsd: 0.03 },
  video: { credits: 60, estimatedCostUsd: 0.25 },
  music: { credits: 30, estimatedCostUsd: 0.1 },
  agent: { credits: 25, estimatedCostUsd: 0.05 },
  ads_copy: { credits: 10, estimatedCostUsd: 0.01 },
};
