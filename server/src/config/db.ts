import mongoose from "mongoose";
import { env } from "./env.js";
import { logger } from "./logger.js";

export type DbStatus = "connected" | "pending" | "disconnected" | "error";

let status: DbStatus = "pending";
let lastDbError: string | null = null;
let listenersRegistered = false;

function registerConnectionListeners(): void {
  if (listenersRegistered) return;
  listenersRegistered = true;

  mongoose.connection.on("connected", () => {
    status = "connected";
    lastDbError = null;
    logger.info("MongoDB Atlas connection established");
  });
  mongoose.connection.on("reconnected", () => {
    status = "connected";
    lastDbError = null;
    logger.info("MongoDB Atlas connection reconnected");
  });
  mongoose.connection.on("disconnected", () => {
    status = env.MONGODB_URI ? "disconnected" : "pending";
    logger.warn("MongoDB connection disconnected");
  });
  mongoose.connection.on("error", (err) => {
    status = "error";
    lastDbError = err instanceof Error ? err.message : String(err);
    logger.error({ err }, "MongoDB connection error");
  });
}

export function getDbStatus(): DbStatus {
  if (mongoose.connection.readyState === 1) {
    return "connected";
  }
  return status;
}

export function getDbError(): string | null {
  return lastDbError;
}

export async function connectDb(uriOverride?: string): Promise<DbStatus> {
  registerConnectionListeners();

  const uri = uriOverride !== undefined ? uriOverride : env.MONGODB_URI;
  if (!uri) {
    status = "pending";
    lastDbError = null;
    logger.warn("MONGODB_URI is empty; starting server with db: pending");
    return status;
  }

  try {
    await mongoose.connect(uri, {
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
    });
    status = "connected";
    lastDbError = null;
    return status;
  } catch (err) {
    status = "error";
    lastDbError = err instanceof Error ? err.message : "MongoDB connection failed";
    throw err;
  }
}

export async function disconnectDb(): Promise<void> {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  status = env.MONGODB_URI ? "disconnected" : "pending";
}
