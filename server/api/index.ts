import express from "express";
import { createApp } from "../src/app.js";
import { connectDb, getDbStatus } from "../src/config/db.js";

let dbConnectPromise: Promise<unknown> | null = null;

async function ensureDbConnected(): Promise<void> {
  if (getDbStatus() === "connected") return;
  if (!dbConnectPromise) {
    dbConnectPromise = connectDb().catch((err) => {
      dbConnectPromise = null;
      throw err;
    });
  }
  await dbConnectPromise;
}

const serverlessApp = express();

serverlessApp.use(async (req, _res, next) => {
  try {
    await ensureDbConnected();
    next();
  } catch (err) {
    // Allow /api/health to report db: "error" cleanly instead of crashing the function
    if (req.path === "/api/health" || req.path === "/health") {
      next();
      return;
    }
    next(err);
  }
});

serverlessApp.use(createApp());

export default serverlessApp;
