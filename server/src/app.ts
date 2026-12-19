import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import { env } from "./config/env.js";
import { httpLogger } from "./config/logger.js";
import { csrfProtect } from "./middlewares/csrf.js";
import { errorHandler, notFoundHandler } from "./middlewares/error.js";
import { apiRateLimiter } from "./middlewares/rateLimit.js";
import { hppGuard, mongoSanitize } from "./middlewares/security.js";
import apiRouter from "./routes/index.js";
import { HttpError } from "./utils/HttpError.js";

export function createApp() {
  const app = express();

  app.set("trust proxy", 1);
  app.disable("x-powered-by");

  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'none'"],
          frameAncestors: ["'none'"],
          baseUri: ["'none'"],
          formAction: ["'none'"],
        },
      },
      crossOriginResourcePolicy: { policy: "same-site" },
      referrerPolicy: { policy: "no-referrer" },
    })
  );

  const allowedOrigins = new Set([env.CLIENT_URL]);
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || allowedOrigins.has(origin.replace(/\/+$/, ""))) {
          callback(null, true);
          return;
        }
        callback(new HttpError(403, "Origin not allowed by CORS policy"));
      },
      credentials: true,
      methods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
      allowedHeaders: ["Content-Type", "Authorization", "X-Scan-Secret", "X-CSRF-Token"],
      maxAge: 600,
    })
  );

  app.use(httpLogger);
  app.use(express.json({ limit: "2mb" }));
  app.use(cookieParser());
  app.use(hppGuard());
  app.use(mongoSanitize);

  app.use("/api", apiRateLimiter, csrfProtect, apiRouter);
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
