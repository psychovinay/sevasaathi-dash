import mongoose from "mongoose";
import Booking from "../models/Booking.js";
import WorkerProfile from "../models/WorkerProfile.js";
import { AppError } from "../utils/AppError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { assertCategory } from "./auth.controller.js";

// Booking.customer/.worker are populated for display and collapsed to a small summary —
// never the full User/WorkerProfile document — so a booking never leaks another account's data.
function serializeBooking(doc) {
  const b = { ...doc };
  b.id = b._id.toString();
  delete b._id;
  delete b.__v;
  if (b.worker && typeof b.worker === "object" && b.worker._id) {
    const w = b.worker;
    b.worker = { id: w._id.toString(), fullName: w.fullName, phone: w.phone, serviceCategory: w.serviceCategory, channel: w.channel, location: w.location };
  } else if (b.worker) {
    b.worker = b.worker.toString();
  }
  if (b.customer && typeof b.customer === "object" && b.customer._id) {
    const c = b.customer;
    b.customer = { id: c._id.toString(), name: c.name, phone: c.phone, location: c.location };
  } else if (b.customer) {
    b.customer = b.customer.toString();
  }
  return b;
}

// POST /api/bookings — customer requests a smartphone worker.
export const createBooking = asyncHandler(async (req, res) => {
  const { workerId, serviceCategory, area, notes, offeredPrice, scheduledDate } = req.body;
  if (!mongoose.isValidObjectId(workerId)) throw new AppError("Worker not found", 404);
  const worker = await WorkerProfile.findById(workerId);
  if (!worker) throw new AppError("Worker not found", 404);
  if (worker.channel !== "smartphone") throw new AppError("This worker takes bookings by phone call only", 400);
  if (worker.verificationStatus !== "verified" || worker.activationStatus !== "active") {
    throw new AppError("This worker is not currently available for booking", 400);
  }
  await assertCategory(serviceCategory);

  const booking = await Booking.create({
    customer: req.user._id,
    worker: worker._id,
    serviceCategory,
    area,
    notes,
    offeredPrice: offeredPrice ?? null,
    scheduledDate: scheduledDate ? new Date(scheduledDate) : null,
  });
  res.status(201).json({ success: true, data: serializeBooking(booking.toObject()) });
});

// GET /api/bookings/me — the signed-in customer's own booking requests.
export const listMyBookings = asyncHandler(async (req, res) => {
  const bookings = await Booking.find({ customer: req.user._id })
    .sort({ createdAt: -1 })
    .populate("worker", "fullName phone serviceCategory channel location")
    .lean();
  res.json({ success: true, data: bookings.map(serializeBooking) });
});

// GET /api/bookings/worker — booking requests addressed to the signed-in worker.
export const listWorkerBookings = asyncHandler(async (req, res) => {
  const profile = await WorkerProfile.findOne({ user: req.user._id });
  if (!profile) throw new AppError("Worker profile not completed yet", 404);
  const bookings = await Booking.find({ worker: profile._id })
    .sort({ createdAt: -1 })
    .populate("customer", "name phone location")
    .lean();
  res.json({ success: true, data: bookings.map(serializeBooking) });
});

// PATCH /api/bookings/:id/status — worker accepts/rejects a pending request, or completes an accepted one.
export const updateBookingStatus = asyncHandler(async (req, res) => {
  const profile = await WorkerProfile.findOne({ user: req.user._id });
  if (!profile) throw new AppError("Worker profile not completed yet", 404);
  const booking = await Booking.findOne({ _id: req.params.id, worker: profile._id });
  if (!booking) throw new AppError("Booking not found", 404);
  const { status } = req.body;
  if (["accepted", "rejected"].includes(status) && booking.status !== "pending") {
    throw new AppError("This request has already been responded to", 400);
  }
  if (status === "completed" && booking.status !== "accepted") {
    throw new AppError("Only accepted bookings can be marked complete", 400);
  }
  booking.status = status;
  if (status === "accepted" || status === "rejected") booking.respondedAt = new Date();
  if (status === "completed") booking.completedAt = new Date();
  await booking.save();
  res.json({ success: true, data: serializeBooking(booking.toObject()) });
});

// PATCH /api/bookings/:id/cancel — customer cancels their own still-open booking.
export const cancelBooking = asyncHandler(async (req, res) => {
  const booking = await Booking.findOne({ _id: req.params.id, customer: req.user._id });
  if (!booking) throw new AppError("Booking not found", 404);
  if (!["pending", "accepted"].includes(booking.status)) throw new AppError("This booking can no longer be cancelled", 400);
  booking.status = "cancelled";
  booking.cancelledAt = new Date();
  await booking.save();
  res.json({ success: true, data: serializeBooking(booking.toObject()) });
});
