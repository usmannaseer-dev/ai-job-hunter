import { Router } from "express";
import * as matchController from "../controllers/match.controller.js";
import { authenticate } from "../middlewares/auth.js";

const router = Router();

router.use(authenticate);
router.get("/", matchController.listMatches);
router.post("/:jobId", matchController.scoreJob);
router.post("/:jobId/tailor-bullets", matchController.tailorBullets);

export default router;
