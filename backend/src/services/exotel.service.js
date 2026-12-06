// Thin wrapper over the Exotel Voice API. Used ONLY for IVR calls (never SMS/WhatsApp/etc.).
// Credentials come exclusively from backend env vars (config/env.js) — never hardcoded, never
// sent to the frontend. If Exotel isn't configured yet, every call here is a documented no-op
// (`skipped: true`) — this file never fabricates a successful call.
import axios from "axios";
import env from "../config/env.js";

export function isExotelConfigured() {
  const c = env.exotel;
  return Boolean(c.apiKey && c.apiToken && c.accountSid && c.exophone && c.outboundAppId && c.publicAppUrl);
}

function client() {
  const c = env.exotel;
  return axios.create({
    baseURL: `https://${c.apiHost}/v1/Accounts/${c.accountSid}`,
    auth: { username: c.apiKey, password: c.apiToken },
    timeout: 10_000,
  });
}

// Connect-to-Flow URL: Exotel runs this App Bazaar flow once the worker answers.
function flowUrl(appId) {
  return `http://my.exotel.com/${env.exotel.accountSid}/exoml/start_voice/${appId}`;
}

export function webhookUrl(path) {
  const token = env.exotel.webhookToken ? `?token=${encodeURIComponent(env.exotel.webhookToken)}` : "";
  return `${env.exotel.publicAppUrl.replace(/\/$/, "")}/api/webhooks/exotel/${path}${token}`;
}

// Places an outbound call to a basic-phone worker about one booking. The flow plays the job
// details and captures "1" (accept) / "2" (reject) via the Passthru applet -> /webhooks/exotel/ivr.
// Returns { skipped: true, reason } when Exotel isn't configured — callers must store that as
// ivrStatus="not_configured" on the booking, never as a fake success.
export async function placeJobOfferCall({ booking, worker }) {
  if (!isExotelConfigured()) {
    return { skipped: true, reason: "Exotel is not configured (missing EXOTEL_* env vars)" };
  }
  const customField = JSON.stringify({ bookingId: String(booking._id), workerId: String(worker._id) });
  const res = await client().post(
    "/Calls/connect",
    new URLSearchParams({
      From: worker.phone,
      CallerId: env.exotel.exophone,
      Url: `${flowUrl(env.exotel.outboundAppId)}?bookingId=${booking._id}`,
      CallType: "trans",
      StatusCallback: webhookUrl("status"),
      StatusCallbackEvents: "terminal,answered",
      CustomField: customField,
    }).toString(),
    { headers: { "Content-Type": "application/x-www-form-urlencoded" } },
  );
  return { skipped: false, callSid: res.data?.Call?.Sid ?? null, raw: res.data };
}
