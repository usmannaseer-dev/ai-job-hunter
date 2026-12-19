import { Router } from "express";
import { z } from "zod";
import * as adminController from "../controllers/admin.controller.js";
import { authenticate, requireAdmin } from "../middlewares/auth.js";
import { validate } from "../middlewares/validate.js";
import { objectIdSchema } from "../utils/ssrf.js";

const listUsersQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(1000).optional(),
  limit: z.coerce.number().int().min(1).max(50).optional(),
});

const roleParamSchema = z.object({ id: objectIdSchema });
const roleBodySchema = z.object({ role: z.enum(["user", "admin"]) });

const router = Router();

router.use(authenticate, requireAdmin);
router.get("/overview", adminController.getAdminOverview);
router.get("/users", validate({ query: listUsersQuerySchema }), adminController.listAdminUsers);
router.patch(
  "/users/:id/role",
  validate({ params: roleParamSchema, body: roleBodySchema }),
  adminController.updateUserRole
);

export default router;
