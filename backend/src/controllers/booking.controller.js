import mongoose from "mongoose";
import Booking, { MAX_NEGOTIATION_ROUNDS } from "../models/Booking.js";
import WorkerProfile from "../models/WorkerProfile.js";
import CallLog from "../models/CallLog.js";
import { AppError } from "../utils/AppError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { assertCategory } from "./auth.controller.js";
import { placeJobOfferCall } from "../services/exotel.service.js";
import { notify } from "../services/notification.service.js";

// Booking.customer/.worker are populated for display and collapsed to a small summary —
// never the full User/WorkerProfile document — so a booking never leaks another account's data.
export function serializeBooking(doc) {
  const b = { ...doc };
  b.id = b._id.toString();
  delete b._id;
  delete b.__v;
  // Defensive defaults: .lean() returns raw Mongo documents with no schema defaults applied, so
  // bookings created before the negotiation/IVR fields existed would otherwise come back with
  // these as undefined instead of their intended defaults.
  b.round = b.round ?? 1;
  b.lastOfferBy = b.lastOfferBy ?? "customer";
  b.negotiationHistory = b.negotiationHistory ?? [];
  b.ivrStatus = b.ivrStatus ?? "not_applicable";
  b.ivrCallSid = b.ivrCallSid ?? null;
  b.rating = b.rating ?? null;
  b.ratingComment = b.ratingComment ?? "";
  b.ratedAt = b.ratedAt ?? null;
  if (b.worker && typeof b.worker === "object" && b.worker._id) {
    const w = b.worker;
    const picture = w.user && typeof w.user === "object" ? w.user.picture || null : null;
    b.worker = { id: w._id.toString(), fullName: w.fullName, phone: w.phone, serviceCategory: w.serviceCategory, channel: w.channel, location: w.location, picture };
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

// Fires the IVR call for a basic-phone worker right after a booking is created. Never blocks or
// fails the booking itself — any Exotel error (or missing config) is recorded on the booking +
// a CallLog row, not swallowed and not reported as a fake success.
async function maybeTriggerIvr(booking, worker) {
  if (worker.channel !== "basic_phone") return; // smartphone workers are notified in-app instead
  try {
    const result = await placeJobOfferCall({ booking, worker });
    if (result.skipped) {
      booking.ivrStatus = "not_configured";
      await CallLog.create({ booking: booking._id, worker: worker._id, direction: "outbound", purpose: "job_offer", toPhone: worker.phone, status: "failed", failureReason: result.reason });
    } else {
      booking.ivrStatus = "queued";
      booking.ivrCallSid = result.callSid;
      await CallLog.create({ callSid: result.callSid, booking: booking._id, worker: worker._id, direction: "outbound", purpose: "job_offer", toPhone: worker.phone, status: "queued", rawPayload: result.raw });
    }
  } catch (err) {
    booking.ivrStatus = "failed";
    await CallLog.create({ booking: booking._id, worker: worker._id, direction: "outbound", purpose: "job_offer", toPhone: worker.phone, status: "failed", failureReason: err.message });
  }
  await booking.save();
}

// POST /api/bookings — customer requests a worker (smartphone: responds in-app; basic-phone:
// gets an automatic IVR call with the job details).
export const createBooking = asyncHandler(async (req, res) => {
  const { workerId, serviceCategory, area, notes, offeredPrice, scheduledDate } = req.body;
  if (!mongoose.isValidObjectId(workerId)) throw new AppError("Worker not found", 404);
  const worker = await WorkerProfile.findById(workerId);
  if (!worker) throw new AppError("Worker not found", 404);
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
    negotiationHistory: offeredPrice != null ? [{ by: "customer", price: offeredPrice, note: notes || "" }] : [],
    ivrStatus: worker.channel === "basic_phone" ? "queued" : "not_applicable",
  });
  await maybeTriggerIvr(booking, worker);
  // Smartphone workers get an in-app notification instead of a call.
  await notify(worker.user, {
    type: "booking_created",
    title: "New booking request",
    body: `${req.user.name} requested ${serviceCategory} service in ${area}.`,
    booking: booking._id,
  });
  res.status(201).json({ success: true, data: serializeBooking(booking.toObject()) });
});

// GET /api/bookings/me — the signed-in customer's own booking requests.
export const listMyBookings = asyncHandler(async (req, res) => {
  const bookings = await Booking.find({ customer: req.user._id })
    .sort({ createdAt: -1 })
    .populate({ path: "worker", select: "fullName phone serviceCategory channel location user", populate: { path: "user", select: "picture" } })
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

// Atomically applies a worker's accept/reject decision — used by both the authenticated route
// and the Exotel IVR webhook (digit 1/2) — so a near-simultaneous app tap and phone keypress can
// never both "win" and flip the booking twice. The conditional filter (status + lastOfferBy) is
// the guard: whichever request's findOneAndUpdate loses the race simply matches nothing.
export async function applyWorkerDecision(bookingId, workerId, decision) {
  if (!mongoose.isValidObjectId(bookingId) || !mongoose.isValidObjectId(workerId)) return null;
  const booking = await Booking.findOneAndUpdate(
    { _id: bookingId, worker: workerId, status: { $in: ["pending", "negotiating"] }, lastOfferBy: "customer" },
    { $set: { status: decision, respondedAt: new Date() } },
    { new: true },
  );
  if (booking) {
    const worker = await WorkerProfile.findById(workerId).select("fullName");
    await notify(booking.customer, {
      type: decision === "accepted" ? "booking_accepted" : "booking_rejected",
      title: decision === "accepted" ? "Booking accepted!" : "Booking declined",
      body: `${worker?.fullName ?? "The worker"} ${decision === "accepted" ? "accepted" : "declined"} your booking request.`,
      booking: booking._id,
    });
  }
  return booking;
}

// PATCH /api/bookings/:id/status — worker accepts/rejects the customer's current offer, or marks
// an accepted booking complete. Countering happens on a separate endpoint (POST .../counter).
export const updateBookingStatus = asyncHandler(async (req, res) => {
  const profile = await WorkerProfile.findOne({ user: req.user._id });
  if (!profile) throw new AppError("Worker profile not completed yet", 404);
  const { status } = req.body;
  let booking;

  if (status === "accepted" || status === "rejected") {
    booking = await applyWorkerDecision(req.params.id, profile._id, status);
    if (!booking) {
      const exists = await Booking.exists({ _id: req.params.id, worker: profile._id });
      if (!exists) throw new AppError("Booking not found", 404);
      throw new AppError("This request is no longer awaiting a direct accept/reject — it may already be answered, or it's your turn to counter instead", 409);
    }
  } else {
    booking = await Booking.findOneAndUpdate(
      { _id: req.params.id, worker: profile._id, status: "accepted" },
      { $set: { status: "completed", completedAt: new Date() } },
      { new: true },
    );
    if (!booking) {
      const exists = await Booking.exists({ _id: req.params.id, worker: profile._id });
      throw new AppError(exists ? "Only accepted bookings can be marked complete" : "Booking not found", exists ? 400 : 404);
    }
    await notify(booking.customer, {
      type: "booking_completed",
      title: "Job marked complete",
      body: `${profile.fullName} marked your booking as complete.`,
      booking: booking._id,
    });
  }
  res.json({ success: true, data: serializeBooking(booking.toObject()) });
});

// POST /api/bookings/:id/counter — worker proposes a different price for the customer's current offer.
// Atomic findOneAndUpdate (not read-then-save): the turn/round guard lives in the filter itself, so a
// counter that raced against a just-applied accept/reject can never clobber it back to "negotiating".
export const counterAsWorker = asyncHandler(async (req, res) => {
  const profile = await WorkerProfile.findOne({ user: req.user._id });
  if (!profile) throw new AppError("Worker profile not completed yet", 404);
  const { price, note } = req.body;

  const booking = await Booking.findOneAndUpdate(
    { _id: req.params.id, worker: profile._id, status: { $in: ["pending", "negotiating"] }, lastOfferBy: "customer", round: { $lt: MAX_NEGOTIATION_ROUNDS } },
    {
      $push: { negotiationHistory: { by: "worker", price, note: note || "" } },
      $set: { offeredPrice: price, lastOfferBy: "worker", status: "negotiating" },
      $inc: { round: 1 },
    },
    { new: true },
  );
  if (!booking) {
    const existing = await Booking.findOne({ _id: req.params.id, worker: profile._id });
    if (!existing) throw new AppError("Booking not found", 404);
    if (existing.round >= MAX_NEGOTIATION_ROUNDS) throw new AppError(`Maximum of ${MAX_NEGOTIATION_ROUNDS} negotiation rounds reached — please accept or reject`, 400);
    throw new AppError("There's no offer from the customer awaiting your response", 409);
  }
  await notify(booking.customer, {
    type: "booking_countered",
    title: "New price offer",
    body: `${profile.fullName} proposed ₹${price} for your booking.`,
    booking: booking._id,
  });
  res.json({ success: true, data: serializeBooking(booking.toObject()) });
});

// POST /api/bookings/:id/respond — customer accepts, rejects, or counters the worker's latest counter-offer.
// Same atomic pattern as counterAsWorker above.
export const respondToCounter = asyncHandler(async (req, res) => {
  const { action, price, note } = req.body;
  const filter = { _id: req.params.id, customer: req.user._id, status: { $in: ["pending", "negotiating"] }, lastOfferBy: "worker" };
  let update;
  if (action === "accept") {
    update = { $set: { status: "accepted", respondedAt: new Date() } };
  } else if (action === "reject") {
    update = { $set: { status: "rejected", respondedAt: new Date() } };
  } else {
    filter.round = { $lt: MAX_NEGOTIATION_ROUNDS };
    update = {
      $push: { negotiationHistory: { by: "customer", price, note: note || "" } },
      $set: { offeredPrice: price, lastOfferBy: "customer", status: "negotiating" },
      $inc: { round: 1 },
    };
  }

  const booking = await Booking.findOneAndUpdate(filter, update, { new: true });
  if (!booking) {
    const existing = await Booking.findOne({ _id: req.params.id, customer: req.user._id });
    if (!existing) throw new AppError("Booking not found", 404);
    if (action === "counter" && existing.round >= MAX_NEGOTIATION_ROUNDS) throw new AppError(`Maximum of ${MAX_NEGOTIATION_ROUNDS} negotiation rounds reached — please accept or reject`, 400);
    throw new AppError("There's no counter-offer from the worker awaiting your response", 409);
  }
  const worker = await WorkerProfile.findById(booking.worker).select("user");
  if (worker?.user) {
    await notify(worker.user, {
      type: action === "counter" ? "booking_countered" : action === "accept" ? "booking_accepted" : "booking_rejected",
      title: action === "counter" ? "Customer countered" : action === "accept" ? "Booking confirmed!" : "Booking declined",
      body:
        action === "counter"
          ? `${req.user.name} proposed ₹${price} for your booking.`
          : action === "accept"
            ? `${req.user.name} accepted your price offer.`
            : `${req.user.name} declined your price offer.`,
      booking: booking._id,
    });
  }
  res.json({ success: true, data: serializeBooking(booking.toObject()) });
});

// POST /api/bookings/:id/rating — customer rates the worker once the job is completed. Upsert:
// calling it again updates the same rating rather than erroring, so a customer can fix a mis-tap.
export const rateBooking = asyncHandler(async (req, res) => {
  const { rating, comment } = req.body;
  const booking = await Booking.findOneAndUpdate(
    { _id: req.params.id, customer: req.user._id, status: "completed" },
    { $set: { rating, ratingComment: comment || "", ratedAt: new Date() } },
    { new: true },
  );
  if (!booking) {
    const exists = await Booking.exists({ _id: req.params.id, customer: req.user._id });
    throw new AppError(exists ? "Only a completed booking can be rated" : "Booking not found", exists ? 400 : 404);
  }
  res.json({ success: true, data: serializeBooking(booking.toObject()) });
});
export const cancelBooking = asyncHandler(async (req, res) => {
  const booking = await Booking.findOne({ _id: req.params.id, customer: req.user._id });
  if (!booking) throw new AppError("Booking not found", 404);
  if (!["pending", "negotiating", "accepted"].includes(booking.status)) throw new AppError("This booking can no longer be cancelled", 400);
  booking.status = "cancelled";
  booking.cancelledAt = new Date();
  await booking.save();
  const worker = await WorkerProfile.findById(booking.worker).select("user");
  if (worker?.user) {
    await notify(worker.user, {
      type: "booking_cancelled",
      title: "Booking cancelled",
      body: `${req.user.name} cancelled a booking request.`,
      booking: booking._id,
    });
  }
  res.json({ success: true, data: serializeBooking(booking.toObject()) });
});
