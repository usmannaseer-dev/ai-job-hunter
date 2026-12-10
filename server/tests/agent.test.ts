import request from "supertest";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { env } from "../src/config/env.js";
import { processAgentJob } from "../src/jobs/processors/agent.processor.js";
import { resetQueueEnqueuer, setQueueEnqueuer } from "../src/jobs/queues.js";
import {
  resetAgentPlanner,
  resetBrowserDriverFactory,
  setAgentPlanner,
  setBrowserDriverFactory,
} from "../src/services/gemini/agent.service.js";
import { resetStorageUploader, setStorageUploader } from "../src/services/storage.service.js";
import { clearMemoryMongo, startMemoryMongo, stopMemoryMongo } from "./setup/mongo.js";

describe("AI Browser Agent (Playwright + Human Approval)", () => {
  const app = createApp();

  beforeAll(async () => {
    await startMemoryMongo();
  });

  beforeEach(async () => {
    await clearMemoryMongo();
    env.GEMINI_AGENT_MODEL = "mock-gemini-agent";
    setQueueEnqueuer(async () => {});
    setStorageUploader(async ({ key }) => `https://cdn.local/${key}`);
    setBrowserDriverFactory(async () => ({
      goto: async () => {},
      click: async () => {},
      type: async () => {},
      screenshot: async () => Buffer.from("png"),
      getSummary: async () => "Checkout Page",
      close: async () => {},
    }));
  });

  afterEach(() => {
    resetQueueEnqueuer();
    resetStorageUploader();
    resetBrowserDriverFactory();
    resetAgentPlanner();
  });

  afterAll(async () => {
    await stopMemoryMongo();
  });

  it("pauses on sensitive action awaiting approval, then resumes and completes on approve", async () => {
    let callCount = 0;
    setAgentPlanner(async () => {
      callCount++;
      if (callCount === 1) {
        return {
          type: "click",
          selector: "#submit-order",
          description: "Click Submit Order button",
          requiresApproval: true,
        };
      }
      return {
        type: "complete",
        description: "Order submitted",
        requiresApproval: false,
        result: "Order #123 confirmed",
      };
    });

    const agent = request.agent(app);
    await agent.post("/api/auth/register").send({
      email: "agent1@example.com",
      password: "Password123!",
      name: "Agent User",
    });

    const createRes = await agent.post("/api/agent/tasks").send({
      goal: "Submit the demo checkout form",
      targetUrl: "https://example.com/checkout",
    });
    expect(createRes.status).toBe(202);
    const taskId = createRes.body.task.id as string;

    const paused = await processAgentJob(taskId);
    expect(paused.status).toBe("awaiting_approval");
    expect(paused.pendingAction?.selector).toBe("#submit-order");

    const approveRes = await agent.post(`/api/agent/tasks/${taskId}/approve`);
    expect(approveRes.status).toBe(200);
    expect(approveRes.body.task.status).toBe("completed");
    expect(approveRes.body.task.result).toBe("Order #123 confirmed");
    expect(approveRes.body.task.steps).toHaveLength(1);
    expect(approveRes.body.task.steps[0].approved).toBe(true);
  });

  it("stops task when user rejects pending action", async () => {
    setAgentPlanner(async () => ({
      type: "click",
      selector: "#delete-account",
      description: "Delete account permanently",
      requiresApproval: true,
    }));

    const agent = request.agent(app);
    await agent.post("/api/auth/register").send({
      email: "agent2@example.com",
      password: "Password123!",
      name: "Agent Rejector",
    });

    const createRes = await agent.post("/api/agent/tasks").send({
      goal: "Inspect account settings",
      targetUrl: "https://example.com/settings",
    });
    const taskId = createRes.body.task.id as string;
    await processAgentJob(taskId);

    const rejectRes = await agent.post(`/api/agent/tasks/${taskId}/reject`);
    expect(rejectRes.status).toBe(200);
    expect(rejectRes.body.task.status).toBe("rejected");
    expect(rejectRes.body.task.steps[0].approved).toBe(false);
  });
});
