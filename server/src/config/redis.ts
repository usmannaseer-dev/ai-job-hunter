import { Redis } from "ioredis";
import { env } from "./env.js";
import { logger } from "./logger.js";
import type { ConnectionStatus } from "./db.js";

let redisClient: Redis | null = null;
let redisStatus: ConnectionStatus = "pending";

export function getRedisStatus(): ConnectionStatus {
  if (redisClient && redisClient.status === "ready") {
    return "connected";
  }
  return redisStatus;
}

export function getRedisClient(): Redis | null {
  return redisClient;
}

export async function connectRedis(urlOverride?: string): Promise<ConnectionStatus> {
  const url = urlOverride ?? env.REDIS_URL;

  if (!url) {
    if (env.NODE_ENV === "production") {
      throw new Error("REDIS_URL is required in production");
    }
    redisStatus = "pending";
    logger.warn("REDIS_URL is empty; starting without Redis connection (redis: pending)");
    return redisStatus;
  }

  redisClient = new Redis(url, { maxRetriesPerRequest: null });
  await redisClient.ping();
  redisStatus = "connected";
  logger.info("Connected to Redis");
  return redisStatus;
}

export async function disconnectRedis(): Promise<void> {
  if (redisClient) {
    await redisClient.quit();
    redisClient = null;
  }
  redisStatus = env.REDIS_URL ? "disconnected" : "pending";
}
