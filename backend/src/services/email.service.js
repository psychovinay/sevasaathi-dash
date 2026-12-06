import axios from "axios";

// Emergent Managed Email — "push" alerts for in-app notifications. Degrades to a silent no-op
// (logged once) when EMERGENT_EMAIL_KEY isn't provisioned yet; never pretends a send succeeded.
const EMAIL_BASE_URL = "https://integrations.emergentagent.com";

export function isEmailConfigured() {
  return Boolean(process.env.EMERGENT_EMAIL_KEY);
}

let warnedMissingKey = false;

// Best-effort structural guardrail (G2/G3 from the Resend playbook): our templates are fixed
// server-side strings with no links, so this should always pass — it exists as a hard stop in
// case a future template accidentally introduces a form or a non-https link.
const CRED_ASK_PHRASES = ["reply with your password", "send your password", "cvv", "seed phrase", "recovery phrase", "confirm your card"];
function assertSafeEmail(subject, html) {
  const lower = `${subject}\n${html}`.toLowerCase();
  if (/<\s*(form|input|textarea|select)\b/i.test(html)) throw new Error("No forms/inputs allowed in email");
  for (const phrase of CRED_ASK_PHRASES) {
    if (lower.includes(phrase)) throw new Error(`Email asks for credentials: "${phrase}"`);
  }
  const hrefs = [...html.matchAll(/(?:href|src)\s*=\s*["']([^"']+)["']/gi)].map((m) => m[1]);
  for (const url of hrefs) {
    if (/^(mailto:|tel:|cid:|#)/i.test(url)) continue;
    if (!/^https:\/\//i.test(url)) throw new Error(`Email links must be absolute https: ${url}`);
  }
}

// Fire-and-forget: a failed/unconfigured send never breaks the caller. Returns the provider's
// email id on success, or null when skipped/failed (never throws).
export async function sendEmail({ to, subject, html, replyTo }) {
  if (!isEmailConfigured()) {
    if (!warnedMissingKey) {
      console.warn("[email] EMERGENT_EMAIL_KEY not set — skipping email send (in-app notification still created).");
      warnedMissingKey = true;
    }
    return null;
  }
  try {
    assertSafeEmail(subject, html);
    const payload = { to: [to], subject, html, from_name: process.env.EMAIL_FROM_NAME || "SevaSaathi" };
    if (replyTo) payload.contact_email = replyTo;
    const resp = await axios.post(`${EMAIL_BASE_URL}/api/v1/email/send`, payload, {
      headers: { "X-Email-Key": process.env.EMERGENT_EMAIL_KEY },
      timeout: 30_000,
    });
    return resp.data?.id ?? null;
  } catch (err) {
    const code = err.response?.data?.code;
    if (code) console.warn(`[email] send paused: ${code} — ${err.response?.data?.message || ""}`);
    else console.error("[email] send failed:", err.message);
    return null;
  }
}

// Plain, link-free transactional template used for every notification email.
export function notificationEmailHtml({ name, title, body }) {
  const brand = process.env.EMAIL_FROM_NAME || "SevaSaathi";
  return (
    `<table role="presentation" width="100%" style="background:#f8fafc;padding:24px 0">` +
    `<tr><td align="center">` +
    `<table role="presentation" width="480" style="background:#ffffff;border-radius:12px;padding:28px;font-family:Arial,sans-serif;color:#0f172a">` +
    `<tr><td style="font-size:18px;font-weight:700;color:#1d4ed8;padding-bottom:12px">${brand}</td></tr>` +
    `<tr><td style="font-size:15px;color:#334155;padding-bottom:4px">Hi ${escapeHtml(name)},</td></tr>` +
    `<tr><td style="font-size:16px;font-weight:600;padding:8px 0">${escapeHtml(title)}</td></tr>` +
    (body ? `<tr><td style="font-size:14px;color:#475569;padding-bottom:12px">${escapeHtml(body)}</td></tr>` : "") +
    `<tr><td style="font-size:12px;color:#94a3b8;padding-top:16px;border-top:1px solid #e2e8f0">Sent by ${brand}. We never ask for your password or payment details by email.</td></tr>` +
    `</table></td></tr></table>`
  );
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}
