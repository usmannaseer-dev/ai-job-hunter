import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import { env } from "./config/env.js";
import { httpLogger } from "./config/logger.js";
import { errorHandler, notFoundHandler } from "./middlewares/error.js";
import { apiRateLimiter } from "./middlewares/rateLimit.js";
import apiRouter from "./routes/index.js";

export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: env.CLIENT_URL,
      credentials: true,
    })
  );
  app.use(httpLogger);
  app.use(express.json({ limit: "2mb" }));
  app.use(cookieParser());
  app.use("/api", apiRateLimiter, apiRouter);
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
