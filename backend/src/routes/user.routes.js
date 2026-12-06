import { Router } from "express";
import { getAvatar } from "../controllers/avatar.controller.js";
import { requireDb } from "../middleware/errorHandler.js";

const router = Router();

// Public — a worker's or customer's photo is shown to anyone they're dealing with.
router.get("/:id/avatar", requireDb, getAvatar);

export default router;
