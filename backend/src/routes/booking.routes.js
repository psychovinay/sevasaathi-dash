import { Router } from "express";
import { createBooking, listMyBookings, listWorkerBookings, updateBookingStatus, cancelBooking, counterAsWorker, respondToCounter, rateBooking } from "../controllers/booking.controller.js";
import { listMessages, sendMessage } from "../controllers/message.controller.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { requireDb } from "../middleware/errorHandler.js";
import { validate } from "../middleware/validate.js";
import { createBookingSchema, bookingWorkerStatusSchema, counterOfferSchema, respondToCounterSchema, sendMessageSchema, rateBookingSchema } from "../validators/schemas.js";

const router = Router();
router.use(requireDb, requireAuth);

router.post("/", requireRole("customer"), validate(createBookingSchema), createBooking);
router.get("/me", requireRole("customer"), listMyBookings);
router.patch("/:id/cancel", requireRole("customer"), cancelBooking);
router.post("/:id/respond", requireRole("customer"), validate(respondToCounterSchema), respondToCounter);
router.post("/:id/rating", requireRole("customer"), validate(rateBookingSchema), rateBooking);

router.get("/worker", requireRole("worker"), listWorkerBookings);
router.patch("/:id/status", requireRole("worker"), validate(bookingWorkerStatusSchema), updateBookingStatus);
router.post("/:id/counter", requireRole("worker"), validate(counterOfferSchema), counterAsWorker);

// Chat: open to either party of the booking (ownership enforced in message.controller.js).
router.get("/:id/messages", listMessages);
router.post("/:id/messages", validate(sendMessageSchema), sendMessage);

export default router;
