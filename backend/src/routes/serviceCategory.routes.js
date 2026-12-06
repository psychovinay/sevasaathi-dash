import { Router } from "express";
import { listServiceCategories, getServiceCategory } from "../controllers/serviceCategory.controller.js";
import { requireDb } from "../middleware/errorHandler.js";

const router = Router();
router.use(requireDb);
router.get("/", listServiceCategories);
router.get("/:slug", getServiceCategory);

export default router;
