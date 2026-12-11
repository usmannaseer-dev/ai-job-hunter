import cron from "node-cron";
import { env } from "../config/env.js";
import { logger } from "../config/logger.js";
import { runJobScan } from "../services/scan.service.js";

export function startScheduledJobs(): void {
  if (!env.ENABLE_CRON) {
    logger.info("Local node-cron disabled (ENABLE_CRON != true); use GitHub Actions daily-scan.yml");
    return;
  }

  // 06:00 PKT = 01:00 UTC daily
  cron.schedule("0 1 * * *", async () => {
    logger.info("Running scheduled daily job scan...");
    try {
      const run = await runJobScan("cron");
      logger.info({ inserted: run.insertedCount, fetched: run.fetchedCount }, "Daily scan complete");
    } catch (err) {
      logger.error({ err }, "Scheduled daily scan failed");
    }
  });
}
