import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { PRICING_PLANS } from "../src/config/pricing.js";
import { CreditLedger } from "../src/models/CreditLedger.js";
import { consumeCredits } from "../src/services/credit.service.js";
import { clearMemoryMongo, startMemoryMongo, stopMemoryMongo } from "./setup/mongo.js";

describe("Billing & Credit Ledger", () => {
  const app = createApp();

  beforeAll(async () => {
    await startMemoryMongo();
  });

  beforeEach(async () => {
    await clearMemoryMongo();
  });

  afterAll(async () => {
    await stopMemoryMongo();
  });

  it("grants initial Free plan credits upon signup and exposes balance & ledger", async () => {
    const agent = request.agent(app);
    await agent.post("/api/auth/register").send({
      email: "credit@example.com",
      password: "Password123!",
      name: "Credit User",
    });

    const creditsRes = await agent.get("/api/billing/credits");
    expect(creditsRes.status).toBe(200);
    expect(creditsRes.body.balance).toBe(PRICING_PLANS.free.monthlyCredits);
    expect(creditsRes.body.plan).toBe("free");

    const ledgerRes = await agent.get("/api/billing/ledger");
    expect(ledgerRes.status).toBe(200);
    expect(ledgerRes.body.entries).toHaveLength(1);
    expect(ledgerRes.body.entries[0].delta).toBe(PRICING_PLANS.free.monthlyCredits);
  });

  it("enforces append-only immutability on CreditLedger and throws 402 when insufficient", async () => {
    const reg = await request(app).post("/api/auth/register").send({
      email: "immut@example.com",
      password: "Password123!",
      name: "Immutable",
    });
    const userId = reg.body.user.id as string;

    await expect(
      CreditLedger.updateOne({ userId }, { $set: { delta: 99999 } })
    ).rejects.toThrow(/append-only/i);

    await expect(CreditLedger.deleteOne({ userId })).rejects.toThrow(/append-only/i);

    await expect(
      consumeCredits({
        userId,
        amount: 5000,
        reason: "test:overage",
      })
    ).rejects.toMatchObject({ statusCode: 402 });
  });

  it("creates checkout session and handles idempotent webhook plan upgrades", async () => {
    const agent = request.agent(app);
    const reg = await agent.post("/api/auth/register").send({
      email: "upgrade@example.com",
      password: "Password123!",
      name: "Upgrader",
    });
    const userId = reg.body.user.id as string;

    const checkoutRes = await agent.post("/api/billing/checkout").send({ plan: "starter" });
    expect(checkoutRes.status).toBe(200);
    expect(checkoutRes.body.checkoutUrl).toContain("starter");

    const webhookPayload = {
      eventId: "evt_starter_001",
      eventType: "subscription.activated",
      userId,
      plan: "starter",
    };

    const wh1 = await request(app).post("/api/billing/webhook").send(webhookPayload);
    expect(wh1.status).toBe(200);
    expect(wh1.body.processed).toBe(true);

    // Duplicate webhook event must be idempotent
    const wh2 = await request(app).post("/api/billing/webhook").send(webhookPayload);
    expect(wh2.status).toBe(200);

    const creditsRes = await agent.get("/api/billing/credits");
    expect(creditsRes.body.plan).toBe("starter");
    expect(creditsRes.body.balance).toBe(
      PRICING_PLANS.free.monthlyCredits + PRICING_PLANS.starter.monthlyCredits
    );
  });
});
