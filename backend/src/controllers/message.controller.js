import Booking from "../models/Booking.js";
import WorkerProfile from "../models/WorkerProfile.js";
import Message from "../models/Message.js";
import { AppError } from "../utils/AppError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { notify } from "../services/notification.service.js";

// Resolves :id to a booking the signed-in user actually owns (either the customer who created it
// or the worker it's addressed to) — chat is scoped to those two parties only, 404 for anyone else
// (never a 403, so a wrong booking id doesn't leak whether it exists).
async function loadOwnedBooking(req) {
  const booking = await Booking.findById(req.params.id);
  if (!booking) throw new AppError("Booking not found", 404);
  if (req.user.role === "customer") {
    if (String(booking.customer) !== String(req.user._id)) throw new AppError("Booking not found", 404);
  } else if (req.user.role === "worker") {
    const profile = await WorkerProfile.findOne({ user: req.user._id });
    if (!profile || String(booking.worker) !== String(profile._id)) throw new AppError("Booking not found", 404);
  } else {
    throw new AppError("Booking not found", 404);
  }
  return booking;
}

// GET /api/bookings/:id/messages — the chat thread for one booking.
export const listMessages = asyncHandler(async (req, res) => {
  await loadOwnedBooking(req);
  const messages = await Message.find({ booking: req.params.id }).sort({ createdAt: 1 });
  res.json({ success: true, data: messages });
});

// POST /api/bookings/:id/messages — body {text}.
export const sendMessage = asyncHandler(async (req, res) => {
  const booking = await loadOwnedBooking(req);
  const message = await Message.create({ booking: req.params.id, by: req.user.role, text: req.body.text });
  const preview = req.body.text.length > 80 ? `${req.body.text.slice(0, 80)}…` : req.body.text;
  if (req.user.role === "customer") {
    const worker = await WorkerProfile.findById(booking.worker).select("user");
    if (worker?.user) await notify(worker.user, { type: "new_message", title: `New message from ${req.user.name}`, body: preview, booking: booking._id });
  } else {
    await notify(booking.customer, { type: "new_message", title: `New message from ${req.user.name}`, body: preview, booking: booking._id });
  }
  res.status(201).json({ success: true, data: message });
});
