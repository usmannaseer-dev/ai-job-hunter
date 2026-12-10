import { Queue, type ConnectionOptions } from "bullmq";
import { logger } from "../config/logger.js";
import { getRedisClient } from "../config/redis.js";

export type QueueName = "media-image" | "media-video" | "media-music" | "browser-agent";

export type QueueEnqueuer = (queueName: QueueName, data: Record<string, unknown>) => Promise<void>;

const queueCache = new Map<QueueName, Queue>();

function getQueue(name: QueueName): Queue | null {
  const redis = getRedisClient();
  if (!redis) {
    return null;
  }
  const existing = queueCache.get(name);
  if (existing) {
    return existing;
  }
  const queue = new Queue(name, {
    connection: redis as unknown as ConnectionOptions,
  });
  queueCache.set(name, queue);
  return queue;
}

const defaultEnqueuer: QueueEnqueuer = async (queueName, data) => {
  const queue = getQueue(queueName);
  if (!queue) {
    logger.warn({ queueName, data }, "Redis is pending; skipping BullMQ enqueue in local mode");
    return;
  }
  await queue.add(queueName, data);
};

let activeEnqueuer: QueueEnqueuer = defaultEnqueuer;

export function setQueueEnqueuer(enqueuer: QueueEnqueuer): void {
  activeEnqueuer = enqueuer;
}

export function resetQueueEnqueuer(): void {
  activeEnqueuer = defaultEnqueuer;
}

export async function enqueueJob(
  queueName: QueueName,
  data: Record<string, unknown>
): Promise<void> {
  await activeEnqueuer(queueName, data);
}
