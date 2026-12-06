import mongoose from "mongoose";

export const CALL_DIRECTIONS = ["outbound", "inbound"];
export const CALL_PURPOSES = ["job_offer", "registration_assistance"];
export const CALL_STATUSES = ["queued", "initiated", "ringing", "in-progress", "completed", "failed", "busy", "no-answer", "unknown"];

// One row per Twilio call (outbound job-offer calls to basic-phone workers, and inbound
// registration-assistance calls). Written by backend/src/controllers/twilio.controller.js and
// backend/src/services/twilio.service.js — never by the frontend, which never talks to Twilio.
const callLogSchema = new mongoose.Schema(
  {
    callSid: { type: String, default: null },
    booking: { type: mongoose.Schema.Types.ObjectId, ref: "Booking", default: null },
    worker: { type: mongoose.Schema.Types.ObjectId, ref: "WorkerProfile", default: null },
    direction: { type: String, enum: CALL_DIRECTIONS, required: true },
    purpose: { type: String, enum: CALL_PURPOSES, required: true },
    fromPhone: { type: String, trim: true, default: "" },
    toPhone: { type: String, trim: true, default: "" },
    digits: { type: String, default: "" },
    status: { type: String, enum: CALL_STATUSES, default: "queued" },
    durationSeconds: { type: Number, default: null },
    recordingUrl: { type: String, default: null },
    failureReason: { type: String, trim: true, maxlength: 300, default: "" },
    rawPayload: { type: mongoose.Schema.Types.Mixed, default: null },
  },
  {
    timestamps: true,
    toJSON: {
      versionKey: false,
      transform: (_doc, ret) => {
        ret.id = ret._id.toString();
        delete ret._id;
        if (ret.booking) ret.booking = ret.booking.toString();
        if (ret.worker) ret.worker = ret.worker.toString();
        return ret;
      },
    },
  },
);

callLogSchema.index({ callSid: 1 });
callLogSchema.index({ worker: 1, createdAt: -1 });
callLogSchema.index({ booking: 1 });
callLogSchema.index({ status: 1, createdAt: -1 });

export default mongoose.model("CallLog", callLogSchema);
