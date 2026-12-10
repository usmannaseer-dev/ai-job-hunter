import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { PRICING_PLANS } from "../src/config/pricing.js";
import { Subscription } from "../src/models/Subscription.js";
import { UsageLog } from "../src/models/UsageLog.js";
import { User } from "../src/models/User.js";
import { clearMemoryMongo, startMemoryMongo, stopMemoryMongo } from "./setup/mongo.js";

describe("Admin Panel & Cost/Revenue Dashboard", () => {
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

  it("blocks non-admin users with 403", async () => {
    const agent = request.agent(app);
    await agent.post("/api/auth/register").send({
      email: "normal@example.com",
      password: "Password123!",
      name: "Normal User",
    });

    const statsRes = await agent.get("/api/admin/stats");
    expect(statsRes.status).toBe(403);
  });

  it("aggregates MRR, AI cost, margin, and manages users with audit logs", async () => {
    const regular = await request(app).post("/api/auth/register").send({
      email: "customer@example.com",
      password: "Password123!",
      name: "Customer",
    });
    const customerId = regular.body.user.id as string;

    const adminAgent = request.agent(app);
    const adminReg = await adminAgent.post("/api/auth/register").send({
      email: "boss@example.com",
      password: "Password123!",
      name: "Admin Boss",
    });
    await User.updateOne({ _id: adminReg.body.user.id }, { role: "admin" });

    await Subscription.create({
      userId: customerId,
      plan: "pro",
      status: "active",
      provider: "local",
    });

    await UsageLog.create({
      userId: customerId,
      feature: "video",
      modelName: "veo-test",
      creditsUsed: 60,
      estimatedCostUsd: 0.25,
    });

    const statsRes = await adminAgent.get("/api/admin/stats");
    expect(statsRes.status).toBe(200);
    expect(statsRes.body.totalUsers).toBe(2);
    expect(statsRes.body.mrrUsd).toBe(100);
    expect(statsRes.body.totalAiCostUsd).toBe(0.25);
    expect(statsRes.body.grossMarginUsd).toBe(99.75);
    expect(statsRes.body.usageByFeature[0].feature).toBe("video");

    const usersRes = await adminAgent.get("/api/admin/users");
    expect(usersRes.status).toBe(200);
    expect(usersRes.body.users).toHaveLength(2);

    const patchRes = await adminAgent
      .patch(`/api/admin/users/${customerId}`)
      .send({ grantCredits: 500, reason: "promo:bonus" });
    expect(patchRes.status).toBe(200);
    expect(patchRes.body.user.creditBalance).toBe(PRICING_PLANS.free.monthlyCredits + 500);

    const auditRes = await adminAgent.get("/api/admin/audit-logs");
    expect(auditRes.status).toBe(200);
    expect(auditRes.body.logs).toHaveLength(1);
    expect(auditRes.body.logs[0].action).toBe("admin.user.update");
  });
});
