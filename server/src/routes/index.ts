import { Router } from "express";
import { getDbError, getDbStatus } from "../config/db.js";
import adminRoutes from "./admin.routes.js";
import aiFeaturesRoutes from "./aiFeatures.routes.js";
import authRoutes from "./auth.routes.js";
import chatRoutes from "./chat.routes.js";
import contactRoutes from "./contact.routes.js";
import jobsRoutes from "./jobs.routes.js";
import matchRoutes from "./match.routes.js";
import profileRoutes from "./profile.routes.js";
import resumesRoutes from "./resumes.routes.js";
import scanRoutes from "./scan.routes.js";
import trackerRoutes from "./tracker.routes.js";

const router = Router();

router.get("/health", (_req, res) => {
  const dbError = getDbError();
  res.json({
    status: "ok",
    service: "ai-job-hunter",
    db: getDbStatus(),
    ...(dbError ? { dbError } : {}),
  });
});

router.use("/admin", adminRoutes);
router.use("/ai-tools", aiFeaturesRoutes);
router.use("/auth", authRoutes);
router.use("/profile", profileRoutes);
router.use("/resumes", resumesRoutes);
router.use("/jobs", jobsRoutes);
router.use("/scan", scanRoutes);
router.use("/match", matchRoutes);
router.use("/tracker", trackerRoutes);
router.use("/chat", chatRoutes);
router.use("/contact", contactRoutes);

export default router;
