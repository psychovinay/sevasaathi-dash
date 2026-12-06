import twilioLib from "twilio";
import CallLog from "../models/CallLog.js";
import Booking from "../models/Booking.js";
import WorkerProfile from "../models/WorkerProfile.js";
import env from "../config/env.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { applyWorkerDecision } from "./booking.controller.js";
import { sayLanguageFor, webhookUrl } from "../services/twilio.service.js";

const VoiceResponse = twilioLib.twiml.VoiceResponse;

// Twilio signs every webhook request with X-Twilio-Signature over the exact public URL (incl.
// query string) + form body. No auth token configured => fail closed, never accept an
// unverified webhook.
function verifySignature(req) {
  if (!env.twilio.authToken) return false;
  const signature = req.header("X-Twilio-Signature") || "";
  const url = `${env.twilio.publicAppUrl.replace(/\/+$/, "")}${req.originalUrl}`;
  return twilioLib.validateRequest(env.twilio.authToken, signature, url, req.body || {});
}

function rejectUnsigned(res) {
  return res.status(403).json({ success: false, error: { message: "Invalid or missing Twilio signature", status: 403 } });
}

// POST /api/webhooks/twilio/voice — Twilio requests this the moment the worker answers. Reads
// the job details out loud (in the worker's preferred language) and gathers a single keypress:
// 1 = accept, 2 = reject.
export const handleVoice = asyncHandler(async (req, res) => {
  if (!verifySignature(req)) return rejectUnsigned(res);
  const { bookingId, workerId } = req.query;
  const vr = new VoiceResponse();
  const [booking, worker] = await Promise.all([
    bookingId ? Booking.findById(bookingId).lean() : null,
    workerId ? WorkerProfile.findById(workerId).lean() : null,
  ]);
  const lang = sayLanguageFor(worker?.preferredLanguage);

  if (!booking || !worker) {
    vr.say({ language: lang }, "Sorry, this job request is no longer available. Goodbye.");
    vr.hangup();
    return res.type("text/xml").send(vr.toString());
  }

  const priceText = booking.offeredPrice ? ` The offered price is ${booking.offeredPrice} rupees.` : "";
  const gather = vr.gather({
    input: "dtmf",
    numDigits: 1,
    timeout: 8,
    action: webhookUrl("gather", { bookingId, workerId }),
    method: "POST",
  });
  gather.say({ language: lang }, `Hello. You have a new ${booking.serviceCategory} job request in ${booking.area}.${priceText} Press 1 to accept, or press 2 to reject.`);
  vr.say({ language: lang }, "We did not receive your response. Goodbye.");
  vr.hangup();
  res.type("text/xml").send(vr.toString());
});

// POST /api/webhooks/twilio/gather — the worker's keypad response from the <Gather> above.
export const handleGather = asyncHandler(async (req, res) => {
  if (!verifySignature(req)) return rejectUnsigned(res);
  const { bookingId, workerId } = req.query;
  const digits = req.body.Digits || "";
  const callSid = req.body.CallSid || null;
  const worker = workerId ? await WorkerProfile.findById(workerId).lean() : null;
  const lang = sayLanguageFor(worker?.preferredLanguage);

  await CallLog.findOneAndUpdate(
    { callSid },
    { $set: { digits, rawPayload: req.body }, $setOnInsert: { direction: "outbound", purpose: "job_offer", booking: bookingId || null, worker: workerId || null, status: "in-progress" } },
    { upsert: true },
  );

  const vr = new VoiceResponse();
  if ((digits === "1" || digits === "2") && bookingId && workerId) {
    await applyWorkerDecision(bookingId, workerId, digits === "1" ? "accepted" : "rejected");
    vr.say({ language: lang }, digits === "1" ? "You accepted this job. Thank you." : "You rejected this job.");
  } else {
    vr.say({ language: lang }, "Invalid input. Goodbye.");
  }
  vr.hangup();
  res.type("text/xml").send(vr.toString());
});

// POST /api/webhooks/twilio/status — call-status callbacks (queued/ringing/completed/...).
// Acknowledged immediately (Twilio retries an un-acked callback); all DB work happens after the
// response, inside its own try/catch — a write failure here must never attempt a second response
// and must never go unlogged.
const KNOWN_CALL_STATUSES = new Set(["queued", "initiated", "ringing", "in-progress", "completed", "failed", "busy", "no-answer", "unknown"]);
function normalizeCallStatus(raw) {
  const s = String(raw || "unknown").toLowerCase();
  if (KNOWN_CALL_STATUSES.has(s)) return s;
  if (s === "in_progress" || s === "answered") return "in-progress";
  if (s === "no_answer" || s === "noanswer") return "no-answer";
  if (s === "canceled" || s === "cancelled") return "failed";
  return "unknown";
}

export const handleStatus = asyncHandler(async (req, res) => {
  if (!verifySignature(req)) return rejectUnsigned(res);
  res.sendStatus(200);

  try {
    const { bookingId, workerId } = req.query;
    const callSid = req.body.CallSid;
    if (!callSid) return;
    const status = normalizeCallStatus(req.body.CallStatus);
    const update = {
      status,
      durationSeconds: Number(req.body.CallDuration) || null,
      recordingUrl: req.body.RecordingUrl || null,
      rawPayload: req.body,
    };
    if (["failed", "busy", "no-answer"].includes(status)) update.failureReason = req.body.ErrorMessage || status;

    await CallLog.findOneAndUpdate(
      { callSid },
      { $set: update, $setOnInsert: { direction: "outbound", purpose: "job_offer", booking: bookingId || null, worker: workerId || null } },
      { upsert: true },
    );
    if (bookingId) await Booking.updateOne({ _id: bookingId }, { $set: { ivrStatus: status, ivrCallSid: callSid } });
  } catch (err) {
    // Response is already sent — log only. Twilio won't retry a 200'd callback, so this is the
    // only place this failure is visible; it must never be swallowed silently.
    console.error("[twilio] status webhook post-processing failed:", err.message);
  }
});

// POST /api/webhooks/twilio/inbound — a basic-phone worker calling SevaSaathi's Twilio number
// directly to ask for registration help. Logged only; admin-assisted registration (POST
// /api/admin/workers) stays the real registration path. Point the Twilio number's "A call comes
// in" webhook (Twilio Console -> Phone Numbers) at this URL.
export const handleInbound = asyncHandler(async (req, res) => {
  if (!verifySignature(req)) return rejectUnsigned(res);
  await CallLog.create({
    callSid: req.body.CallSid || null,
    direction: "inbound",
    purpose: "registration_assistance",
    fromPhone: req.body.From || "",
    toPhone: req.body.To || "",
    status: "in-progress",
    rawPayload: req.body,
  });
  const vr = new VoiceResponse();
  vr.say({ language: "en-IN" }, "Thank you for calling SevaSaathi. An admin will contact you shortly to complete your registration. Goodbye.");
  vr.hangup();
  res.type("text/xml").send(vr.toString());
});
