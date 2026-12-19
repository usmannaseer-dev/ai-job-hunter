import mongoose from "mongoose";
import { connectDb, disconnectDb, getDbStatus } from "../config/db.js";
import { logger } from "../config/logger.js";
import { AiCallLog } from "../models/AiCallLog.js";
import { AiProviderConfig } from "../models/AiProviderConfig.js";
import { AiResponseCache } from "../models/AiResponseCache.js";
import { Application } from "../models/Application.js";
import { AuditLog } from "../models/AuditLog.js";
import { ChatMessage } from "../models/ChatMessage.js";
import { ContactMessage } from "../models/ContactMessage.js";
import { Job } from "../models/Job.js";
import { MatchScore } from "../models/MatchScore.js";
import { RagChunk } from "../models/RagChunk.js";
import { RagDocument } from "../models/RagDocument.js";
import { RefreshToken } from "../models/RefreshToken.js";
import { ScanRun } from "../models/ScanRun.js";
import { User } from "../models/User.js";

const MODELS = [
  User,
  Job,
  ScanRun,
  MatchScore,
  Application,
  ChatMessage,
  ContactMessage,
  AuditLog,
  RefreshToken,
  AiResponseCache,
  AiProviderConfig,
  AiCallLog,
  RagDocument,
  RagChunk,
];

async function initDb() {
  const status = await connectDb();
  if (status !== "connected") {
    throw new Error(`MongoDB not connected (status: ${getDbStatus()}). Check MONGODB_URI.`);
  }

  for (const model of MODELS) {
    await model.createCollection();
    await model.syncIndexes();
  }

  const dbName = mongoose.connection.name;
  const collections = await mongoose.connection.db?.listCollections().toArray();
  const names = (collections ?? []).map((c) => c.name).sort();
  logger.info({ dbName, count: names.length, collections: names }, "MongoDB initialized");
  console.log(`Initialized database "${dbName}" collections: ${names.join(", ")}`);
  await disconnectDb();
}

initDb().catch(async (err) => {
  logger.error({ err }, "Failed to initialize MongoDB");
  await disconnectDb();
  process.exit(1);
});
