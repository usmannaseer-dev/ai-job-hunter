import { Router } from "express";
import { z } from "zod";
import * as adminController from "../controllers/admin.controller.js";
import * as adminAiController from "../controllers/adminAi.controller.js";
import { authenticate, requireAdmin } from "../middlewares/auth.js";
import { validate } from "../middlewares/validate.js";
import { objectIdSchema } from "../utils/ssrf.js";

const listUsersQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(1000).optional(),
  limit: z.coerce.number().int().min(1).max(50).optional(),
});

const roleParamSchema = z.object({ id: objectIdSchema });
const roleBodySchema = z.object({ role: z.enum(["user", "admin"]) });

const providerParamSchema = z.object({
  providerId: z.enum([
    "gemini",
    "groq",
    "openrouter",
    "cloudflare",
    "huggingface",
    "local-rule",
    "openai",
    "anthropic",
  ]),
});

const upsertProviderSchema = z.object({
  enabled: z.boolean().optional(),
  priority: z.number().int().min(1).max(100).optional(),
  modelOverride: z.string().trim().max(120).optional(),
  accountId: z.string().trim().max(120).optional(),
  apiKey: z.string().trim().min(8).max(256).optional(),
  clearApiKey: z.boolean().optional(),
});

const killSwitchSchema = z.object({ enabled: z.boolean() });

const router = Router();

router.use(authenticate, requireAdmin);
router.get("/overview", adminController.getAdminOverview);
router.get("/users", validate({ query: listUsersQuerySchema }), adminController.listAdminUsers);
router.patch(
  "/users/:id/role",
  validate({ params: roleParamSchema, body: roleBodySchema }),
  adminController.updateUserRole
);
router.get("/ai-providers", adminAiController.listAdminAiProviders);
router.get("/ai-metrics", adminAiController.getAdminAiMetrics);
router.put(
  "/ai-providers/:providerId",
  validate({ params: providerParamSchema, body: upsertProviderSchema }),
  adminAiController.upsertAdminAiProvider
);
router.post(
  "/ai-providers/:providerId/test",
  validate({ params: providerParamSchema }),
  adminAiController.testAdminAiProvider
);
router.post(
  "/ai-providers/kill-switch",
  validate({ body: killSwitchSchema }),
  adminAiController.toggleAdminKillSwitch
);

export default router;
