import mongoose from "mongoose";

export const NOTIFICATION_TYPES = [
  "booking_created",
  "booking_accepted",
  "booking_rejected",
  "booking_countered",
  "booking_completed",
  "booking_cancelled",
  "new_message",
];

// An in-app notification for one user (customer or smartphone worker). Basic-phone workers have
// no User account and are never notified here — they're reached by IVR instead.
// Mirrored on the frontend by `Notification` in frontend/src/types/api.ts.
const notificationSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    type: { type: String, enum: NOTIFICATION_TYPES, required: true },
    title: { type: String, required: true, trim: true, maxlength: 150 },
    body: { type: String, trim: true, maxlength: 300, default: "" },
    booking: { type: mongoose.Schema.Types.ObjectId, ref: "Booking", default: null },
    read: { type: Boolean, default: false },
  },
  {
    timestamps: true,
    toJSON: {
      versionKey: false,
      transform: (_doc, ret) => {
        ret.id = ret._id.toString();
        delete ret._id;
        ret.user = ret.user.toString();
        if (ret.booking) ret.booking = ret.booking.toString();
        return ret;
      },
    },
  },
);

notificationSchema.index({ user: 1, createdAt: -1 });
notificationSchema.index({ user: 1, read: 1 });

export default mongoose.model("Notification", notificationSchema);
