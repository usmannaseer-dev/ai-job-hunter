import { Router } from "express";
import { z } from "zod";
import * as authController from "../controllers/auth.controller.js";
import { authenticate } from "../middlewares/auth.js";
import { authRateLimiter } from "../middlewares/rateLimit.js";
import { validate } from "../middlewares/validate.js";

const registerSchema = z.object({
  email: z.string().trim().email().max(160),
  password: z.string().min(8).max(128),
  name: z.string().trim().min(2).max(80),
});

const loginSchema = z.object({
  email: z.string().trim().email().max(160),
  password: z.string().min(1).max(128),
});

const deleteAccountSchema = z.object({
  password: z.string().min(1).max(128),
  confirmation: z.literal("DELETE"),
});

const router = Router();

router.get("/csrf", authController.getCsrfToken);
router.post("/register", authRateLimiter, validate({ body: registerSchema }), authController.register);
router.post("/login", authRateLimiter, validate({ body: loginSchema }), authController.login);
router.post("/demo", authRateLimiter, authController.demoLogin);
router.post("/refresh", authRateLimiter, authController.refreshSession);
router.post("/logout", authController.logout);
router.post("/logout-all", authenticate, authController.logoutAll);
router.delete(
  "/account",
  authenticate,
  authRateLimiter,
  validate({ body: deleteAccountSchema }),
  authController.deleteAccount
);
router.get("/me", authenticate, authController.me);

export default router;
