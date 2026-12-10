import request from "supertest";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { env } from "../src/config/env.js";
import { OPERATION_COSTS, PRICING_PLANS } from "../src/config/pricing.js";
import { processImageJob } from "../src/jobs/processors/image.processor.js";
import { processMusicJob } from "../src/jobs/processors/music.processor.js";
import { processVideoJob } from "../src/jobs/processors/video.processor.js";
import { resetQueueEnqueuer, setQueueEnqueuer } from "../src/jobs/queues.js";
import { UsageLog } from "../src/models/UsageLog.js";
import { resetImageGenerator, setImageGenerator } from "../src/services/gemini/image.service.js";
import { resetMusicGenerator, setMusicGenerator } from "../src/services/gemini/music.service.js";
import { resetVideoGenerator, setVideoGenerator } from "../src/services/gemini/video.service.js";
import { resetStorageUploader, setStorageUploader } from "../src/services/storage.service.js";
import { clearMemoryMongo, startMemoryMongo, stopMemoryMongo } from "./setup/mongo.js";

describe("Media Studio & Workers", () => {
  const app = createApp();
  const enqueued: Array<{ queue: string; data: Record<string, unknown> }> = [];

  beforeAll(async () => {
    await startMemoryMongo();
  });

  beforeEach(async () => {
    await clearMemoryMongo();
    enqueued.length = 0;
    env.GEMINI_IMAGE_MODEL = "mock-imagen";
    env.VEO_MODEL = "mock-veo";
    env.LYRIA_MODEL = "mock-lyria";

    setQueueEnqueuer(async (queue, data) => {
      enqueued.push({ queue, data });
    });
    setStorageUploader(async ({ key }) => `https://cdn.local/${key}`);
    setImageGenerator(async (_prompt, model) => ({
      buffer: Buffer.from("img"),
      contentType: "image/png",
      extension: "png",
      model,
    }));
    setVideoGenerator(async (_prompt, model) => ({
      buffer: Buffer.from("vid"),
      contentType: "video/mp4",
      extension: "mp4",
      model,
    }));
    setMusicGenerator(async (_prompt, model) => ({
      buffer: Buffer.from("aud"),
      contentType: "audio/wav",
      extension: "wav",
      model,
    }));
  });

  afterEach(() => {
    resetQueueEnqueuer();
    resetStorageUploader();
    resetImageGenerator();
    resetVideoGenerator();
    resetMusicGenerator();
  });

  afterAll(async () => {
    await stopMemoryMongo();
  });

  it("enqueues image & music jobs, processes them, records usage, and lists jobs", async () => {
    const agent = request.agent(app);
    await agent.post("/api/auth/register").send({
      email: "media@example.com",
      password: "Password123!",
      name: "Creator",
    });

    const imgRes = await agent.post("/api/media/image").send({ prompt: "Neon skyline at dusk" });
    expect(imgRes.status).toBe(202);
    expect(enqueued[0].queue).toBe("media-image");

    const musRes = await agent.post("/api/media/music").send({ prompt: "Ambient synthwave" });
    expect(musRes.status).toBe(202);
    expect(enqueued[1].queue).toBe("media-music");

    const processedImg = await processImageJob(imgRes.body.job.id);
    expect(processedImg.status).toBe("completed");
    expect(processedImg.outputUrl).toContain(".png");

    const processedMus = await processMusicJob(musRes.body.job.id);
    expect(processedMus.status).toBe("completed");
    expect(processedMus.outputUrl).toContain(".wav");

    const listRes = await agent.get("/api/media");
    expect(listRes.status).toBe(200);
    expect(listRes.body.jobs).toHaveLength(2);

    const logs = await UsageLog.find({});
    expect(logs).toHaveLength(2);
  });

  it("refunds credits when a video processor fails", async () => {
    const agent = request.agent(app);
    await agent.post("/api/auth/register").send({
      email: "refund@example.com",
      password: "Password123!",
      name: "Refunder",
    });

    const vidRes = await agent.post("/api/media/video").send({ prompt: "Ocean waves at sunrise" });
    expect(vidRes.status).toBe(202);

    const afterEnqueue = await agent.get("/api/billing/credits");
    expect(afterEnqueue.body.balance).toBe(
      PRICING_PLANS.free.monthlyCredits - OPERATION_COSTS.video.credits
    );

    setVideoGenerator(async () => {
      throw new Error("Veo quota error");
    });

    const failedJob = await processVideoJob(vidRes.body.job.id);
    expect(failedJob.status).toBe("failed");
    expect(failedJob.error).toContain("Veo quota error");

    const afterRefund = await agent.get("/api/billing/credits");
    expect(afterRefund.body.balance).toBe(PRICING_PLANS.free.monthlyCredits);
  });
});
