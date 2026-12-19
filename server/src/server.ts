import { createApp } from "./app.js";
import { connectDb, disconnectDb } from "./config/db.js";
import { env } from "./config/env.js";
import { logger } from "./config/logger.js";
import { startScheduledJobs } from "./jobs/cron.js";
import { seedAdminFromEnv } from "./services/adminSeed.service.js";

async function bootstrap() {
  const dbStatus = await connectDb();
  if (dbStatus === "connected") {
    await seedAdminFromEnv();
  }
  startScheduledJobs();
  const app = createApp();
  const server = app.listen(env.PORT, () => {
    logger.info(`AI Job Hunter API listening on http://localhost:${env.PORT}`);
  });

  const shutdown = async () => {
    logger.info("Shutting down server...");
    server.close(async () => {
      await disconnectDb();
      process.exit(0);
    });
  };

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

bootstrap().catch((err) => {
  logger.error({ err }, "Failed to start server");
  process.exit(1);
});
