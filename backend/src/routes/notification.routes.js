import { Router } from "express";
import { listNotifications, markRead, markAllRead } from "../controllers/notification.controller.js";
import { requireAuth } from "../middleware/auth.js";
import { requireDb } from "../middleware/errorHandler.js";

const router = Router();
router.use(requireDb, requireAuth);

router.get("/", listNotifications);
router.patch("/read-all", markAllRead);
router.patch("/:id/read", markRead);

export default router;
