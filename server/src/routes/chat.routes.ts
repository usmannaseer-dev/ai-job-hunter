import { Router } from "express";
import { z } from "zod";
import * as chatController from "../controllers/chat.controller.js";
import { authenticate } from "../middlewares/auth.js";
import { validate } from "../middlewares/validate.js";

const streamSchema = z.object({
  content: z.string().trim().min(1).max(6000),
  jobId: z.string().optional(),
});

const router = Router();

router.use(authenticate);
router.get("/messages", chatController.getMessages);
router.delete("/messages", chatController.clearMessages);
router.post("/stream", validate({ body: streamSchema }), chatController.streamMessage);

export default router;
