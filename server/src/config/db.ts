import mongoose from "mongoose";
import { env } from "./env.js";
import { logger } from "./logger.js";

export type ConnectionStatus = "connected" | "pending" | "disconnected";

let dbStatus: ConnectionStatus = "pending";

export function getDbStatus(): ConnectionStatus {
  if (mongoose.connection.readyState === 1) {
    return "connected";
  }
  return dbStatus;
}

export async function connectDb(uriOverride?: string): Promise<ConnectionStatus> {
  const uri = uriOverride ?? env.MONGODB_URI;

  if (!uri) {
    if (env.NODE_ENV === "production") {
      throw new Error("MONGODB_URI is required in production");
    }
    dbStatus = "pending";
    logger.warn("MONGODB_URI is empty; starting without MongoDB connection (db: pending)");
    return dbStatus;
  }

  await mongoose.connect(uri);
  dbStatus = "connected";
  logger.info("Connected to MongoDB");
  return dbStatus;
}

export async function disconnectDb(): Promise<void> {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  dbStatus = env.MONGODB_URI ? "disconnected" : "pending";
}
