import { Router } from "express";
import * as scanController from "../controllers/scan.controller.js";
import { authenticate } from "../middlewares/auth.js";
import { requireScanSecret } from "../middlewares/scanSecret.js";

const router = Router();

router.post("/trigger", requireScanSecret, scanController.triggerWebhookScan);
router.post("/run", requireScanSecret, scanController.triggerWebhookScan);
router.post("/manual", authenticate, scanController.triggerManualScan);
router.get("/runs", authenticate, scanController.listScanRuns);

export default router;
