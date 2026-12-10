import { Router } from "express";
import * as chatController from "../controllers/chat.controller.js";
import { authenticate } from "../middlewares/auth.js";
import { requireCredits } from "../middlewares/requireCredits.js";
import { validate } from "../middlewares/validate.js";
import { createChatSchema, sendMessageSchema } from "../validators/chat.validator.js";

const router = Router();

router.use(authenticate);

router.get("/", chatController.list);
router.post("/", validate({ body: createChatSchema }), chatController.create);
router.get("/:id", chatController.getOne);
router.delete("/:id", chatController.remove);
router.post(
  "/:id/messages",
  requireCredits("chat"),
  validate({ body: sendMessageSchema }),
  chatController.sendMessage
);

export default router;
