import { Router } from "express";
import * as scanController from "../controllers/scan.controller.js";
import { authenticate } from "../middlewares/auth.js";
import { scanRateLimiter } from "../middlewares/rateLimit.js";
import { requireScanSecret } from "../middlewares/scanSecret.js";

const router = Router();

router.post("/trigger", requireScanSecret, scanController.triggerWebhookScan);
router.post("/run", requireScanSecret, scanController.triggerWebhookScan);
router.post("/manual", authenticate, scanRateLimiter, scanController.triggerManualScan);
router.get("/runs", authenticate, scanController.listScanRuns);
router.get("/sources", scanController.listJobSources);

export default router;
