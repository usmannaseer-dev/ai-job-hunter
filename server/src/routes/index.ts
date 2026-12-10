import { Router } from "express";
import { getDbStatus } from "../config/db.js";
import { getRedisStatus } from "../config/redis.js";
import adminRoutes from "./admin.routes.js";
import adsRoutes from "./ads.routes.js";
import agentRoutes from "./agent.routes.js";
import authRoutes from "./auth.routes.js";
import billingRoutes from "./billing.routes.js";
import chatRoutes from "./chat.routes.js";
import mediaRoutes from "./media.routes.js";

const router = Router();

router.get("/health", (_req, res) => {
  res.json({
    status: "ok",
    db: getDbStatus(),
    redis: getRedisStatus(),
  });
});

router.use("/auth", authRoutes);
router.use("/billing", billingRoutes);
router.use("/chats", chatRoutes);
router.use("/media", mediaRoutes);
router.use("/agent", agentRoutes);
router.use("/ads", adsRoutes);
router.use("/admin", adminRoutes);

export default router;
