import { Router } from "express";
import { getMyProfile, completeMyProfile } from "../controllers/worker.controller.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { requireDb } from "../middleware/errorHandler.js";
import { validate } from "../middleware/validate.js";
import { completeWorkerProfileSchema } from "../validators/schemas.js";

const router = Router();
router.use(requireDb, requireAuth, requireRole("worker"));

router.get("/me/profile", getMyProfile);
router.post("/me/profile", validate(completeWorkerProfileSchema), completeMyProfile);

export default router;
