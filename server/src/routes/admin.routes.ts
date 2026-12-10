import { Router } from "express";
import * as adminController from "../controllers/admin.controller.js";
import { authenticate } from "../middlewares/auth.js";
import { requireRole } from "../middlewares/requireRole.js";
import { validate } from "../middlewares/validate.js";
import { updateUserSchema } from "../validators/admin.validator.js";

const router = Router();

router.use(authenticate, requireRole("admin"));

router.get("/stats", adminController.getStats);
router.get("/users", adminController.listUsers);
router.patch("/users/:id", validate({ body: updateUserSchema }), adminController.updateUser);
router.get("/audit-logs", adminController.getAuditLogs);

export default router;
