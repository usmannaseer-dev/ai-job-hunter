import { Router } from "express";
import { z } from "zod";
import * as contactController from "../controllers/contact.controller.js";
import { authRateLimiter } from "../middlewares/rateLimit.js";
import { validate } from "../middlewares/validate.js";

const contactSchema = z.object({
  name: z.string().trim().min(2, "Please enter your name").max(100),
  email: z.string().email("Please enter a valid email address").max(160),
  topic: z.string().trim().min(2, "Please pick or enter a topic").max(120),
  message: z.string().trim().min(10, "Message should be at least 10 characters").max(3000),
});

const router = Router();

router.post("/", authRateLimiter, validate({ body: contactSchema }), contactController.submitContact);

export default router;
