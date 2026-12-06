import { Router } from "express";
import { createBooking, listMyBookings, listWorkerBookings, updateBookingStatus, cancelBooking } from "../controllers/booking.controller.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { requireDb } from "../middleware/errorHandler.js";
import { validate } from "../middleware/validate.js";
import { createBookingSchema, bookingWorkerStatusSchema } from "../validators/schemas.js";

const router = Router();
router.use(requireDb, requireAuth);

router.post("/", requireRole("customer"), validate(createBookingSchema), createBooking);
router.get("/me", requireRole("customer"), listMyBookings);
router.patch("/:id/cancel", requireRole("customer"), cancelBooking);

router.get("/worker", requireRole("worker"), listWorkerBookings);
router.patch("/:id/status", requireRole("worker"), validate(bookingWorkerStatusSchema), updateBookingStatus);

export default router;
