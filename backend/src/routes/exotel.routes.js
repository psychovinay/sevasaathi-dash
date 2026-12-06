import { Router } from "express";
import { handleIvr, handleStatus } from "../controllers/exotel.controller.js";
import { requireDb } from "../middleware/errorHandler.js";

// Public webhook endpoints Exotel calls directly (no cookie session — verified via a shared
// secret query token instead, see controllers/exotel.controller.js verifyToken()).
const router = Router();

router.post("/ivr", requireDb, handleIvr);
router.post("/status", requireDb, handleStatus);

export default router;
