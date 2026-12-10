import { Worker, type ConnectionOptions } from "bullmq";
import { connectDb } from "./config/db.js";
import { logger } from "./config/logger.js";
import { connectRedis, getRedisClient } from "./config/redis.js";
import { processAgentJob } from "./jobs/processors/agent.processor.js";
import { processImageJob } from "./jobs/processors/image.processor.js";
import { processMusicJob } from "./jobs/processors/music.processor.js";
import { processVideoJob } from "./jobs/processors/video.processor.js";

async function startWorkers() {
  await connectDb();
  await connectRedis();

  const redis = getRedisClient();
  if (!redis) {
    logger.warn("REDIS_URL is not configured; BullMQ workers not started.");
    return;
  }

  const connection = redis as unknown as ConnectionOptions;

  new Worker("media-image", async (job) => processImageJob(job.data.jobId as string), {
    connection,
  });
  new Worker("media-video", async (job) => processVideoJob(job.data.jobId as string), {
    connection,
  });
  new Worker("media-music", async (job) => processMusicJob(job.data.jobId as string), {
    connection,
  });
  new Worker(
    "browser-agent",
    async (job) =>
      processAgentJob(job.data.taskId as string, Boolean(job.data.approvedPending)),
    { connection }
  );

  logger.info("BullMQ workers started");
}

startWorkers().catch((err) => {
  logger.error({ err }, "Worker startup failed");
  process.exit(1);
});
