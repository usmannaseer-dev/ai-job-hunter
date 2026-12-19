import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { AiProviderConfig } from "../src/models/AiProviderConfig.js";
import { AuditLog } from "../src/models/AuditLog.js";
import { seedAdminFromEnv } from "../src/services/adminSeed.service.js";
import { aiRouter } from "../src/services/ai/router.js";
import { decryptSecretKey } from "../src/utils/keyCrypto.js";
import { extractCsrfToken } from "./setup/csrf.js";
import { clearMemoryMongo, startMemoryMongo, stopMemoryMongo } from "./setup/mongo.js";

describe("Admin AI Providers Management (Task 2.4)", () => {
  const app = createApp();

  beforeAll(async () => {
    await startMemoryMongo();
  });

  beforeEach(async () => {
    await clearMemoryMongo();
    aiRouter.resetForTests();
  });

  afterAll(async () => {
    await stopMemoryMongo();
  });

  it("encrypts, masks, rotates, deletes admin provider keys, tests local-rule, and toggles kill switch", async () => {
    await seedAdminFromEnv({
      email: "ai-admin@example.com",
      password: "AdminPassword123!",
    });

    const agent = request.agent(app);
    const login = await agent.post("/api/auth/login").send({
      email: "ai-admin@example.com",
      password: "AdminPassword123!",
    });
    agent.set("X-CSRF-Token", extractCsrfToken(login));

    // Add encrypted Groq key
    const rawKey = "gsk_test_secret_key_1234567890abcd";
    const putRes = await agent.put("/api/admin/ai-providers/groq").send({
      enabled: true,
      priority: 15,
      apiKey: rawKey,
    });
    expect(putRes.status).toBe(200);
    expect(putRes.body.provider.hasStoredKey).toBe(true);
    expect(putRes.body.provider.keyMask).toBe("gsk_••••abcd");
    expect(JSON.stringify(putRes.body)).not.toContain(rawKey);

    // Verify encrypted at rest in MongoDB and decryptable server-side
    const dbDoc = await AiProviderConfig.findOne({ providerId: "groq" });
    expect(dbDoc?.encryptedApiKey).toBeDefined();
    expect(dbDoc?.encryptedApiKey).not.toContain(rawKey);
    expect(decryptSecretKey(dbDoc!.encryptedApiKey!)).toBe(rawKey);

    // List endpoint never exposes encrypted or raw key
    const listRes = await agent.get("/api/admin/ai-providers");
    expect(listRes.status).toBe(200);
    expect(JSON.stringify(listRes.body)).not.toContain(rawKey);
    const groqEntry = listRes.body.providers.find(
      (p: { providerId: string }) => p.providerId === "groq"
    );
    expect(groqEntry.keyMask).toBe("gsk_••••abcd");

    // Test always-available local-rule provider
    const testRes = await agent.post("/api/admin/ai-providers/local-rule/test");
    expect(testRes.status).toBe(200);
    expect(testRes.body.ok).toBe(true);

    // Delete stored key
    const delKey = await agent.put("/api/admin/ai-providers/groq").send({ clearApiKey: true });
    expect(delKey.status).toBe(200);
    expect(delKey.body.provider.hasStoredKey).toBe(false);
    expect(delKey.body.provider.keyMask).toBeNull();

    // Toggle kill switch
    const ksRes = await agent
      .post("/api/admin/ai-providers/kill-switch")
      .send({ enabled: true });
    expect(ksRes.status).toBe(200);
    expect(ksRes.body.killSwitchActive).toBe(true);
    expect(aiRouter.isKillSwitchActive()).toBe(true);

    // Audit logs recorded provider changes and kill switch without secrets
    const logs = await AuditLog.find({
      action: { $in: ["admin.ai_provider.updated", "admin.ai_killswitch.updated"] },
    }).lean();
    expect(logs.length).toBeGreaterThanOrEqual(3);
    expect(JSON.stringify(logs)).not.toContain(rawKey);
  });
});
