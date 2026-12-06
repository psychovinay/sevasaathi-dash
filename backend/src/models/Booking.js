import mongoose from "mongoose";

export const BOOKING_STATUSES = ["pending", "negotiating", "accepted", "rejected", "completed", "cancelled"];
export const OFFER_BY = ["customer", "worker"];
export const MAX_NEGOTIATION_ROUNDS = 3;
export const IVR_STATUSES = [
  "not_applicable", // worker is channel=smartphone — no IVR call needed, the app is the notification
  "not_configured", // worker is channel=basic_phone but Twilio credentials aren't set yet
  "queued",
  "initiated",
  "ringing",
  "in-progress",
  "completed",
  "failed",
  "no-answer",
  "busy",
  "unknown",
];

const negotiationEntrySchema = new mongoose.Schema(
  {
    by: { type: String, enum: OFFER_BY, required: true },
    price: { type: Number, required: true, min: 0 },
    note: { type: String, trim: true, maxlength: 300, default: "" },
    at: { type: Date, default: Date.now },
  },
  { _id: false },
);

// A customer's booking request to a worker, with a short back-and-forth price negotiation.
// Mirrored on the frontend by `Booking` in frontend/src/types/api.ts — keep both in sync.
//
// Negotiation model: `offeredPrice` is always the price currently "on the table"; `lastOfferBy`
// says who put it there (so it's the OTHER party's turn to accept/reject/counter). `round` starts
// at 1 for the customer's initial request and increments by 1 on every counter-offer, capped at
// MAX_NEGOTIATION_ROUNDS — once reached, the next responder can only accept or reject.
const bookingSchema = new mongoose.Schema(
  {
    customer: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    worker: { type: mongoose.Schema.Types.ObjectId, ref: "WorkerProfile", required: true },
    serviceCategory: { type: String, required: true, trim: true, lowercase: true }, // ServiceCategory.slug
    area: { type: String, required: true, trim: true },
    notes: { type: String, trim: true, maxlength: 500, default: "" },
    offeredPrice: { type: Number, min: 0, default: null },
    scheduledDate: { type: Date, default: null },
    status: { type: String, enum: BOOKING_STATUSES, default: "pending" },
    round: { type: Number, default: 1, min: 1, max: MAX_NEGOTIATION_ROUNDS },
    lastOfferBy: { type: String, enum: OFFER_BY, default: "customer" },
    negotiationHistory: { type: [negotiationEntrySchema], default: [] },
    respondedAt: { type: Date, default: null },
    completedAt: { type: Date, default: null },
    cancelledAt: { type: Date, default: null },
    // IVR (Twilio): only meaningful for channel=basic_phone workers, who have no app to respond in.
    ivrStatus: { type: String, enum: IVR_STATUSES, default: "not_applicable" },
    ivrCallSid: { type: String, default: null },
    // Customer's rating of the worker — only settable once the booking is "completed".
    rating: { type: Number, min: 1, max: 5, default: null },
    ratingComment: { type: String, trim: true, maxlength: 300, default: "" },
    ratedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

bookingSchema.index({ customer: 1, createdAt: -1 });
bookingSchema.index({ worker: 1, status: 1, createdAt: -1 });

export default mongoose.model("Booking", bookingSchema);
