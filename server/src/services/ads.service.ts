import { env } from "../config/env.js";
import { getGeminiClient, getModelId } from "../config/gemini.js";
import { OPERATION_COSTS } from "../config/pricing.js";
import { AdsAccount, type IAdsAccount, type WeeklyAdsReport } from "../models/AdsAccount.js";
import { UsageLog } from "../models/UsageLog.js";
import { decryptSecret, encryptSecret } from "../utils/crypto.js";
import { HttpError } from "../utils/HttpError.js";
import { consumeCredits } from "./credit.service.js";

export interface AdCopyResult {
  headlines: string[];
  descriptions: string[];
}

export type AdCopyGenerator = (input: {
  model: string;
  productName: string;
  audience: string;
  tone: string;
}) => Promise<AdCopyResult>;

export type AdsReportFetcher = (input: {
  customerId: string;
  refreshToken: string;
}) => Promise<WeeklyAdsReport>;

const defaultAdCopyGenerator: AdCopyGenerator = async ({
  model,
  productName,
  audience,
  tone,
}) => {
  const ai = getGeminiClient();
  const prompt = `Generate Google Ads copy JSON {headlines: string[], descriptions: string[]} for ${productName}, audience: ${audience}, tone: ${tone}.`;
  const res = await ai.models.generateContent({ model, contents: prompt });
  return JSON.parse(res.text ?? '{"headlines":[],"descriptions":[]}') as AdCopyResult;
};

const defaultReportFetcher: AdsReportFetcher = async ({ customerId }) => {
  if (!env.GOOGLE_ADS_DEVELOPER_TOKEN) {
    throw new HttpError(503, `GOOGLE_ADS_DEVELOPER_TOKEN is required to query ${customerId}`);
  }
  return {
    impressions: 0,
    clicks: 0,
    conversions: 0,
    spendUsd: 0,
    ctr: 0,
    generatedAt: new Date(),
  };
};

let activeCopyGenerator: AdCopyGenerator = defaultAdCopyGenerator;
let activeReportFetcher: AdsReportFetcher = defaultReportFetcher;

export function setAdCopyGenerator(gen: AdCopyGenerator): void {
  activeCopyGenerator = gen;
}
export function resetAdCopyGenerator(): void {
  activeCopyGenerator = defaultAdCopyGenerator;
}
export function setAdsReportFetcher(fetcher: AdsReportFetcher): void {
  activeReportFetcher = fetcher;
}
export function resetAdsReportFetcher(): void {
  activeReportFetcher = defaultReportFetcher;
}

export function toAdsAccountView(account: IAdsAccount) {
  return {
    id: String(account._id),
    customerId: account.customerId,
    accountName: account.accountName,
    status: account.status,
    lastReport: account.lastReport ?? null,
    createdAt: account.createdAt,
  };
}

export async function connectAdsAccount(input: {
  userId: string;
  customerId: string;
  accountName: string;
  refreshToken: string;
}): Promise<IAdsAccount> {
  const encryptedRefreshToken = encryptSecret(input.refreshToken);
  return AdsAccount.findOneAndUpdate(
    { userId: input.userId, customerId: input.customerId },
    {
      userId: input.userId,
      customerId: input.customerId,
      accountName: input.accountName,
      encryptedRefreshToken,
      status: "connected",
    },
    { upsert: true, new: true }
  );
}

export async function listAdsAccounts(userId: string): Promise<IAdsAccount[]> {
  return AdsAccount.find({ userId }).sort({ createdAt: -1 });
}

export async function disconnectAdsAccount(userId: string, accountId: string): Promise<void> {
  const deleted = await AdsAccount.findOneAndDelete({ _id: accountId, userId });
  if (!deleted) throw new HttpError(404, "Ads account not found");
}

export async function generateAdCopy(input: {
  userId: string;
  productName: string;
  audience: string;
  tone: string;
}): Promise<AdCopyResult> {
  const model = getModelId("GEMINI_TEXT_MODEL");
  const copy = await activeCopyGenerator({
    model,
    productName: input.productName,
    audience: input.audience,
    tone: input.tone,
  });

  const cost = OPERATION_COSTS.ads_copy;
  await consumeCredits({
    userId: input.userId,
    amount: cost.credits,
    reason: "usage:ads_copy",
  });

  await UsageLog.create({
    userId: input.userId,
    feature: "ads_copy",
    modelName: model,
    creditsUsed: cost.credits,
    estimatedCostUsd: cost.estimatedCostUsd,
    metadata: { productName: input.productName },
  });

  return copy;
}

export async function fetchWeeklyReport(
  userId: string,
  accountId: string
): Promise<WeeklyAdsReport> {
  const account = await AdsAccount.findOne({ _id: accountId, userId });
  if (!account) throw new HttpError(404, "Ads account not found");

  const refreshToken = decryptSecret(account.encryptedRefreshToken);
  const report = await activeReportFetcher({
    customerId: account.customerId,
    refreshToken,
  });

  account.lastReport = report;
  await account.save();
  return report;
}
