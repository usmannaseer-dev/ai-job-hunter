import request from "supertest";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { env } from "../src/config/env.js";
import { AdsAccount } from "../src/models/AdsAccount.js";
import {
  resetAdCopyGenerator,
  resetAdsReportFetcher,
  setAdCopyGenerator,
  setAdsReportFetcher,
} from "../src/services/ads.service.js";
import { clearMemoryMongo, startMemoryMongo, stopMemoryMongo } from "./setup/mongo.js";

describe("Google Ads Module", () => {
  const app = createApp();

  beforeAll(async () => {
    await startMemoryMongo();
  });

  beforeEach(async () => {
    await clearMemoryMongo();
    env.GEMINI_TEXT_MODEL = "mock-gemini-text";
    setAdCopyGenerator(async ({ productName }) => ({
      headlines: [`Try ${productName} Today`, `Scale With ${productName}`],
      descriptions: [`Automate your workflow using ${productName}.`],
    }));
    setAdsReportFetcher(async () => ({
      impressions: 12000,
      clicks: 480,
      conversions: 34,
      spendUsd: 210.5,
      ctr: 4.0,
      generatedAt: new Date(),
    }));
  });

  afterEach(() => {
    resetAdCopyGenerator();
    resetAdsReportFetcher();
  });

  afterAll(async () => {
    await stopMemoryMongo();
  });

  it("encrypts refresh token at rest, generates ad copy, and fetches weekly report", async () => {
    const agent = request.agent(app);
    await agent.post("/api/auth/register").send({
      email: "ads@example.com",
      password: "Password123!",
      name: "Marketer",
    });

    const connectRes = await agent.post("/api/ads/accounts").send({
      customerId: "123-456-7890",
      accountName: "Acme Ads",
      refreshToken: "secret-oauth-refresh-token",
    });
    expect(connectRes.status).toBe(201);
    const accountId = connectRes.body.account.id as string;

    // Refresh token must be encrypted in DB and omitted from view
    const rawDoc = await AdsAccount.findById(accountId);
    expect(rawDoc?.encryptedRefreshToken).not.toContain("secret-oauth-refresh-token");
    expect(connectRes.body.account.encryptedRefreshToken).toBeUndefined();

    const copyRes = await agent.post("/api/ads/copy").send({
      productName: "Gemini Studio",
      audience: "SaaS founders",
      tone: "bold",
    });
    expect(copyRes.status).toBe(200);
    expect(copyRes.body.copy.headlines).toContain("Try Gemini Studio Today");

    const reportRes = await agent.get(`/api/ads/accounts/${accountId}/report`);
    expect(reportRes.status).toBe(200);
    expect(reportRes.body.report.impressions).toBe(12000);
    expect(reportRes.body.report.conversions).toBe(34);

    const delRes = await agent.delete(`/api/ads/accounts/${accountId}`);
    expect(delRes.status).toBe(200);
  });
});
