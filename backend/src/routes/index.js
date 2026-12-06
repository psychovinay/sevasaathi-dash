// Root API router — everything is mounted under /api in app.js.
import { Router } from "express";
import healthRoutes from "./health.routes.js";
import serviceCategoryRoutes from "./serviceCategory.routes.js";
import authRoutes from "./auth.routes.js";
import workerRoutes from "./worker.routes.js";
import adminRoutes from "./admin.routes.js";
import bookingRoutes from "./booking.routes.js";
import twilioRoutes from "./twilio.routes.js";
import notificationRoutes from "./notification.routes.js";
import userRoutes from "./user.routes.js";

const router = Router();

router.get("/", (_req, res) => res.json({ success: true, data: { message: "SevaSaathi API", phase: 2 } }));
router.use("/health", healthRoutes);
router.use("/service-categories", serviceCategoryRoutes);
router.use("/auth", authRoutes);
router.use("/workers", workerRoutes);
router.use("/admin", adminRoutes);
router.use("/bookings", bookingRoutes);
router.use("/webhooks/twilio", twilioRoutes);
router.use("/notifications", notificationRoutes);
router.use("/users", userRoutes);

export default router;
