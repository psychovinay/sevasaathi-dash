import Notification from "../models/Notification.js";
import User from "../models/User.js";
import { sendEmail, notificationEmailHtml } from "./email.service.js";

// Fire-and-forget: a notification failure must never break the booking/message flow that
// triggered it. userId is falsy for a basic-phone worker (no account to notify) — no-op then.
export async function notify(userId, { type, title, body, booking }) {
  if (!userId) return;
  try {
    await Notification.create({ user: userId, type, title, body: body || "", booking: booking || null });
  } catch (err) {
    console.error("[notifications] failed to create notification:", err.message);
    return;
  }
  // Email "push" alert — best-effort, never blocks or fails the caller.
  try {
    const user = await User.findById(userId).select("name email");
    if (user?.email) {
      await sendEmail({ to: user.email, subject: title, html: notificationEmailHtml({ name: user.name, title, body }) });
    }
  } catch (err) {
    console.error("[notifications] email alert failed:", err.message);
  }
}
