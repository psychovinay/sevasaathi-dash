import { Router } from "express";
import { getMyProfile, completeMyProfile, updateMyProfile, updateMyAvailability, getMyEarnings, searchWorkers } from "../controllers/worker.controller.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { requireDb } from "../middleware/errorHandler.js";
import { validate } from "../middleware/validate.js";
import { completeWorkerProfileSchema, updateWorkerProfileSchema, updateAvailabilitySchema } from "../validators/schemas.js";

const router = Router();

// Public worker discovery — no sign-in required to browse.
router.get("/search", requireDb, searchWorkers);

router.use(requireDb, requireAuth, requireRole("worker"));
router.get("/me/profile", getMyProfile);
router.post("/me/profile", validate(completeWorkerProfileSchema), completeMyProfile);
router.patch("/me/profile", validate(updateWorkerProfileSchema), updateMyProfile);
router.patch("/me/availability", validate(updateAvailabilitySchema), updateMyAvailability);
router.get("/me/earnings", getMyEarnings);

export default router;
