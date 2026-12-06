import CallLog from "../models/CallLog.js";
import Booking from "../models/Booking.js";
import env from "../config/env.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { applyWorkerDecision } from "./booking.controller.js";

// Exotel can't send custom auth headers from a Passthru/StatusCallback applet, so the webhook
// URLs we hand Exotel (see services/exotel.service.js webhookUrl()) carry a shared-secret query
// token instead. No token configured => the endpoint refuses every request (fail closed), never
// silently accepts unverified webhooks.
function verifyToken(req) {
  return Boolean(env.exotel.webhookToken) && req.query.token === env.exotel.webhookToken;
}

function parseCustomField(raw) {
  try {
    return JSON.parse(raw || "{}");
  } catch {
    return {};
  }
}

// POST /api/webhooks/exotel/ivr — Exotel's Passthru applet. For an outbound job-offer call this
// carries the worker's DTMF digit (1=accept, 2=reject); for an inbound call it's a basic-phone
// worker asking for registration assistance (logged only — admin-assisted registration stays the
// real registration path). Field names vary by Exotel flow/API version, so every field is read
// defensively with aliases, and the body may be form-encoded OR JSON depending on flow config.
export const handleIvr = asyncHandler(async (req, res) => {
  if (!verifyToken(req)) return res.status(403).json({ success: false, error: { message: "Invalid or missing webhook token", status: 403 } });

  const body = req.body || {};
  const digits = body.digits ?? body.Digits ?? body.dtmf ?? "";
  const callSid = body.CallSid ?? body.call_sid ?? null;
  const isInbound = String(body.Direction ?? body.CallType ?? "").toLowerCase().includes("incoming") || String(body.Direction ?? "").toLowerCase().includes("inbound");
  const meta = parseCustomField(body.CustomField ?? body.custom_field);

  if (isInbound || !meta.bookingId) {
    // Inbound registration-assistance call from a basic-phone worker: log the case; an admin
    // follows up and completes registration through POST /api/admin/workers as today.
    await CallLog.create({
      callSid,
      direction: "inbound",
      purpose: "registration_assistance",
      fromPhone: body.From ?? body.CallFrom ?? "",
      toPhone: body.To ?? body.CallTo ?? "",
      digits,
      status: "in-progress",
      rawPayload: body,
    });
    return res.status(200).send("OK");
  }

  await CallLog.findOneAndUpdate(
    { callSid },
    {
      $set: { digits, rawPayload: body },
      $setOnInsert: { direction: "outbound", purpose: "job_offer", booking: meta.bookingId, worker: meta.workerId, status: "in-progress" },
    },
    { upsert: true },
  );

  if (digits === "1" || digits === "2") {
    await applyWorkerDecision(meta.bookingId, meta.workerId, digits === "1" ? "accepted" : "rejected");
    return res.status(200).send("OK"); // 200 = Passthru follows the "success" branch (e.g. confirmation + hangup)
  }
  res.status(302).send("retry"); // 302 = Passthru follows the fallback/retry branch (invalid/no input)
});

// POST /api/webhooks/exotel/status — terminal + answered call-status callbacks. Acknowledged
// immediately (Exotel retries an un-acked callback); all DB work happens after the response is
// sent, inside its own try/catch — a write failure here must never attempt a second response
// (which would throw ERR_HTTP_HEADERS_SENT) and must never go unlogged.
const KNOWN_CALL_STATUSES = new Set(["queued", "initiated", "ringing", "in-progress", "completed", "failed", "busy", "no-answer", "unknown"]);
function normalizeCallStatus(raw) {
  const s = String(raw || "unknown").toLowerCase();
  if (KNOWN_CALL_STATUSES.has(s)) return s;
  if (s === "answered" || s === "in_progress") return "in-progress";
  if (s === "no_answer" || s === "noanswer") return "no-answer";
  return "unknown";
}

export const handleStatus = asyncHandler(async (req, res) => {
  if (!verifyToken(req)) return res.status(403).json({ success: false, error: { message: "Invalid or missing webhook token", status: 403 } });
  res.sendStatus(200);

  try {
    const body = req.body || {};
    const callSid = body.CallSid ?? body.call_sid;
    if (!callSid) return;
    const meta = parseCustomField(body.CustomField ?? body.custom_field);
    const status = normalizeCallStatus(body.Status ?? body.status);

    const update = {
      status,
      durationSeconds: Number(body.ConversationDuration ?? body.Duration) || null,
      recordingUrl: body.RecordingUrl ?? null,
      rawPayload: body,
    };
    if (["failed", "busy", "no-answer"].includes(status)) update.failureReason = body.Status ?? status;

    await CallLog.findOneAndUpdate(
      { callSid },
      { $set: update, $setOnInsert: { direction: "outbound", purpose: "job_offer", booking: meta.bookingId || null, worker: meta.workerId || null } },
      { upsert: true },
    );
    if (meta.bookingId) await Booking.updateOne({ _id: meta.bookingId }, { $set: { ivrStatus: status, ivrCallSid: callSid } });
  } catch (err) {
    // Response is already sent — log only. Exotel won't retry a 200'd callback, so this is the
    // only place this failure is visible; it must never be swallowed silently.
    console.error("[exotel] status webhook post-processing failed:", err.message);
  }
});
