import Notification from "../models/Notification.js";

// Fire-and-forget: a notification failure must never break the booking/message flow that
// triggered it. userId is falsy for a basic-phone worker (no account to notify) — no-op then.
export async function notify(userId, { type, title, body, booking }) {
  if (!userId) return;
  try {
    await Notification.create({ user: userId, type, title, body: body || "", booking: booking || null });
  } catch (err) {
    console.error("[notifications] failed to create notification:", err.message);
  }
}
