import ServiceCategory from "../models/ServiceCategory.js";
import { AppError } from "../utils/AppError.js";
import { asyncHandler } from "../utils/asyncHandler.js";

// GET /api/service-categories — active categories, in display order.
export const listServiceCategories = asyncHandler(async (_req, res) => {
  const categories = await ServiceCategory.find({ isActive: true }).sort({ sortOrder: 1 });
  res.json({ success: true, data: categories });
});

// GET /api/service-categories/:slug
export const getServiceCategory = asyncHandler(async (req, res) => {
  const category = await ServiceCategory.findOne({ slug: req.params.slug.toLowerCase(), isActive: true });
  if (!category) throw new AppError("Service category not found", 404);
  res.json({ success: true, data: category });
});
