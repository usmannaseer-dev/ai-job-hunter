import { Router } from "express";
import * as agentController from "../controllers/agent.controller.js";
import { authenticate } from "../middlewares/auth.js";
import { requireCredits } from "../middlewares/requireCredits.js";
import { validate } from "../middlewares/validate.js";
import { createAgentTaskSchema } from "../validators/agent.validator.js";

const router = Router();

router.use(authenticate);

router.post(
  "/tasks",
  requireCredits("agent"),
  validate({ body: createAgentTaskSchema }),
  agentController.createTask
);
router.get("/tasks", agentController.listTasks);
router.get("/tasks/:id", agentController.getTask);
router.post("/tasks/:id/approve", agentController.approveTask);
router.post("/tasks/:id/reject", agentController.rejectTask);

export default router;
