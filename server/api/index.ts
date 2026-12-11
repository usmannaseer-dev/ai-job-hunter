import type { IncomingMessage, ServerResponse } from "node:http";
import { createApp } from "../src/app.js";
import { connectDb, getDbStatus } from "../src/config/db.js";

const app = createApp();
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

export default async function handler(req: IncomingMessage, res: ServerResponse): Promise<void> {
  await ensureDbConnected();
  app(req, res);
}
