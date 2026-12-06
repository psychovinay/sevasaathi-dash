// Thin wrapper over the Twilio Voice API. Used ONLY for IVR calls (never SMS/WhatsApp/etc.).
// Credentials come exclusively from backend env vars (config/env.js) — never hardcoded, never
// sent to the frontend. If Twilio isn't configured yet, every call here is a documented no-op
// (`skipped: true`) — this file never fabricates a successful call.
import twilioLib from "twilio";
import env from "../config/env.js";

export function isTwilioConfigured() {
  const c = env.twilio;
  return Boolean(c.accountSid && c.authToken && c.fromNumber && c.publicAppUrl);
}

function client() {
  const c = env.twilio;
  return twilioLib(c.accountSid, c.authToken);
}

function base() {
  return env.twilio.publicAppUrl.replace(/\/+$/, "");
}

// SevaSaathi's worker preferredLanguage -> a Twilio-supported <Say> TTS language code.
// Falls back to English for anything not explicitly mapped.
const SAY_LANGUAGE = {
  Marathi: "mr-IN",
  Hindi: "hi-IN",
  English: "en-IN",
  Gujarati: "gu-IN",
  Kannada: "kn-IN",
  Tamil: "ta-IN",
  Telugu: "te-IN",
  Bengali: "bn-IN",
};
export function sayLanguageFor(preferredLanguage) {
  return SAY_LANGUAGE[preferredLanguage] || "en-IN";
}

export function webhookUrl(path, query = {}) {
  const qs = new URLSearchParams(query).toString();
  return `${base()}/api/webhooks/twilio/${path}${qs ? `?${qs}` : ""}`;
}

// Places an outbound call to a basic-phone worker about one booking. Twilio requests our own
// POST /webhooks/twilio/voice (job details read aloud + Gather for 1=accept/2=reject) once the
// worker answers, and posts call-status updates to POST /webhooks/twilio/status. No App Bazaar
// / external IVR builder needed — the whole voice flow is TwiML generated in this app.
// Returns { skipped: true, reason } when Twilio isn't configured — callers must store that as
// ivrStatus="not_configured" on the booking, never as a fake success.
export async function placeJobOfferCall({ booking, worker }) {
  if (!isTwilioConfigured()) {
    return { skipped: true, reason: "Twilio is not configured (missing TWILIO_* env vars)" };
  }
  const query = { bookingId: String(booking._id), workerId: String(worker._id) };
  const call = await client().calls.create({
    from: env.twilio.fromNumber,
    to: worker.phone,
    url: webhookUrl("voice", query),
    method: "POST",
    statusCallback: webhookUrl("status", query),
    statusCallbackMethod: "POST",
    statusCallbackEvent: ["initiated", "ringing", "answered", "completed"],
  });
  return { skipped: false, callSid: call.sid, raw: { status: call.status } };
}
