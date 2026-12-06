import mongoose from "mongoose";

// A per-booking chat message between the customer and the worker. Mirrored on the frontend by
// `Message` in frontend/src/types/api.ts — keep both in sync.
const messageSchema = new mongoose.Schema(
  {
    booking: { type: mongoose.Schema.Types.ObjectId, ref: "Booking", required: true },
    by: { type: String, enum: ["customer", "worker"], required: true },
    text: { type: String, trim: true, required: true, maxlength: 1000 },
  },
  {
    timestamps: true,
    toJSON: {
      versionKey: false,
      transform: (_doc, ret) => {
        ret.id = ret._id.toString();
        delete ret._id;
        ret.booking = ret.booking.toString();
        return ret;
      },
    },
  },
);

messageSchema.index({ booking: 1, createdAt: 1 });

export default mongoose.model("Message", messageSchema);
