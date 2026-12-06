// Root API router — everything is mounted under /api in app.js.
// Phase 2+ resources (auth, workers, bookings, ...) get their own route module here.
import { Router } from "express";
import healthRoutes from "./health.routes.js";
import serviceCategoryRoutes from "./serviceCategory.routes.js";

const router = Router();

router.get("/", (_req, res) => res.json({ success: true, data: { message: "SevaSaathi API", phase: 1 } }));
router.use("/health", healthRoutes);
router.use("/service-categories", serviceCategoryRoutes);

export default router;
