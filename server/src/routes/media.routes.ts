import { Router } from "express";
import * as mediaController from "../controllers/media.controller.js";
import { authenticate } from "../middlewares/auth.js";
import { requireCredits } from "../middlewares/requireCredits.js";
import { validate } from "../middlewares/validate.js";
import { createMediaSchema } from "../validators/media.validator.js";

const router = Router();

router.use(authenticate);

router.post(
  "/image",
  requireCredits("image"),
  validate({ body: createMediaSchema }),
  mediaController.createImage
);
router.post(
  "/video",
  requireCredits("video"),
  validate({ body: createMediaSchema }),
  mediaController.createVideo
);
router.post(
  "/music",
  requireCredits("music"),
  validate({ body: createMediaSchema }),
  mediaController.createMusic
);
router.get("/", mediaController.list);
router.get("/:id", mediaController.getOne);

export default router;
