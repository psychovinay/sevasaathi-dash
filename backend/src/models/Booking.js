import mongoose from "mongoose";

export const BOOKING_STATUSES = ["pending", "accepted", "rejected", "completed", "cancelled"];

// A customer's booking request to a (smartphone) worker. Mirrored on the frontend by
// `Booking` in frontend/src/types/api.ts — keep both in sync.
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
    respondedAt: { type: Date, default: null },
    completedAt: { type: Date, default: null },
    cancelledAt: { type: Date, default: null },
  },
  { timestamps: true },
);

bookingSchema.index({ customer: 1, createdAt: -1 });
bookingSchema.index({ worker: 1, status: 1, createdAt: -1 });

export default mongoose.model("Booking", bookingSchema);
