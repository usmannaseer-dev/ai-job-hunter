import { Router } from "express";
import * as adsController from "../controllers/ads.controller.js";
import { authenticate } from "../middlewares/auth.js";
import { requireCredits } from "../middlewares/requireCredits.js";
import { validate } from "../middlewares/validate.js";
import { connectAdsSchema, generateAdCopySchema } from "../validators/ads.validator.js";

const router = Router();

router.use(authenticate);

router.get("/accounts", adsController.listAccounts);
router.post("/accounts", validate({ body: connectAdsSchema }), adsController.connectAccount);
router.delete("/accounts/:id", adsController.removeAccount);
router.post(
  "/copy",
  requireCredits("ads_copy"),
  validate({ body: generateAdCopySchema }),
  adsController.createAdCopy
);
router.get("/accounts/:id/report", adsController.getReport);

export default router;
