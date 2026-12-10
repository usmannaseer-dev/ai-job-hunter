import request from "supertest";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { env } from "../src/config/env.js";
import { OPERATION_COSTS, PRICING_PLANS } from "../src/config/pricing.js";
import { UsageLog } from "../src/models/UsageLog.js";
import {
  resetChatStreamGenerator,
  setChatStreamGenerator,
} from "../src/services/gemini/chat.service.js";
import { clearMemoryMongo, startMemoryMongo, stopMemoryMongo } from "./setup/mongo.js";

describe("Chat routes (SSE + Search Grounding)", () => {
  const app = createApp();
  const originalTextModel = env.GEMINI_TEXT_MODEL;

  beforeAll(async () => {
    await startMemoryMongo();
  });

  beforeEach(async () => {
    await clearMemoryMongo();
    env.GEMINI_TEXT_MODEL = "mock-gemini-text-model";
    setChatStreamGenerator(async function* () {
      yield { text: "Hello ", inputTokens: 12, outputTokens: 5 };
      yield {
        text: "world!",
        groundingSources: [{ title: "Google", uri: "https://google.com" }],
        inputTokens: 12,
        outputTokens: 10,
      };
    });
  });

  afterEach(() => {
    resetChatStreamGenerator();
    env.GEMINI_TEXT_MODEL = originalTextModel;
  });

  afterAll(async () => {
    await stopMemoryMongo();
  });

  it("creates, streams SSE with grounding, persists messages, deducts credits, and deletes chat", async () => {
    const agent = request.agent(app);
    await agent.post("/api/auth/register").send({
      email: "chat@example.com",
      password: "Password123!",
      name: "Chatter",
    });

    const createRes = await agent.post("/api/chats").send({ useSearchGrounding: true });
    expect(createRes.status).toBe(201);
    const chatId = createRes.body.chat.id as string;

    const sseRes = await agent
      .post(`/api/chats/${chatId}/messages`)
      .send({ content: "Tell me the latest news", useSearchGrounding: true });

    expect(sseRes.status).toBe(200);
    expect(sseRes.headers["content-type"]).toContain("text/event-stream");
    expect(sseRes.text).toContain("event: chunk");
    expect(sseRes.text).toContain("event: grounding");
    expect(sseRes.text).toContain("https://google.com");
    expect(sseRes.text).toContain("event: done");

    const getRes = await agent.get(`/api/chats/${chatId}`);
    expect(getRes.status).toBe(200);
    expect(getRes.body.messages).toHaveLength(2);
    expect(getRes.body.messages[1].content).toBe("Hello world!");
    expect(getRes.body.messages[1].groundingSources).toEqual([
      { title: "Google", uri: "https://google.com" },
    ]);

    const creditsRes = await agent.get("/api/billing/credits");
    expect(creditsRes.body.balance).toBe(
      PRICING_PLANS.free.monthlyCredits - OPERATION_COSTS.chat.credits
    );

    const logs = await UsageLog.find({});
    expect(logs).toHaveLength(1);
    expect(logs[0].feature).toBe("chat");
    expect(logs[0].modelName).toBe("mock-gemini-text-model");

    const delRes = await agent.delete(`/api/chats/${chatId}`);
    expect(delRes.status).toBe(200);
  });
});
