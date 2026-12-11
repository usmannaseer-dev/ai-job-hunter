import { connectDb, disconnectDb } from "../config/db.js";
import { logger } from "../config/logger.js";
import { runJobScan } from "../services/scan.service.js";

async function main() {
  const status = await connectDb();
  if (status !== "connected") {
    throw new Error("MONGODB_URI must be configured to run scan script");
  }
  const run = await runJobScan("github-actions");
  logger.info(
    { fetched: run.fetchedCount, inserted: run.insertedCount, skipped: run.skippedCount },
    "CLI scan completed"
  );
  await disconnectDb();
}

main().catch(async (err) => {
  logger.error({ err }, "CLI scan failed");
  await disconnectDb();
  process.exit(1);
});
