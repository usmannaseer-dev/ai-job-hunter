import { Router } from "express";
import * as billingController from "../controllers/billing.controller.js";
import { authenticate } from "../middlewares/auth.js";
import { validate } from "../middlewares/validate.js";
import { checkoutSchema, webhookSchema } from "../validators/billing.validator.js";

const router = Router();

router.get("/plans", billingController.plans);
router.get("/credits", authenticate, billingController.credits);
router.get("/ledger", authenticate, billingController.ledger);
router.post("/checkout", authenticate, validate({ body: checkoutSchema }), billingController.checkout);
router.post("/webhook", validate({ body: webhookSchema }), billingController.webhook);

export default router;
