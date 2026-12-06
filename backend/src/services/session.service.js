import crypto from "node:crypto";
import Session from "../models/Session.js";
import env from "../config/env.js";

export const SESSION_COOKIE = "ss_session";
const TTL_MS = env.sessionTtlDays * 24 * 60 * 60 * 1000;

export const hashToken = (token) => crypto.createHash("sha256").update(token).digest("hex");

const cookieOptions = () => ({
  httpOnly: true,
  secure: true,
  sameSite: "lax",
  path: "/",
});

// Creates a server-side session and sets the httpOnly cookie. Tokens are never returned in JSON.
export async function startSession(res, req, user) {
  const token = crypto.randomBytes(32).toString("base64url");
  await Session.create({
    tokenHash: hashToken(token),
    user: user._id,
    expiresAt: new Date(Date.now() + TTL_MS),
    userAgent: String(req.headers["user-agent"] || "").slice(0, 200),
  });
  res.cookie(SESSION_COOKIE, token, { ...cookieOptions(), maxAge: TTL_MS });
}

export async function endSession(req, res) {
  const token = readToken(req);
  if (token) await Session.deleteOne({ tokenHash: hashToken(token) });
  res.clearCookie(SESSION_COOKIE, cookieOptions());
}

export function readToken(req) {
  const fromCookie = req.cookies?.[SESSION_COOKIE];
  if (fromCookie) return fromCookie;
  const header = req.headers.authorization || "";
  return header.startsWith("Bearer ") ? header.slice(7) : null;
}

export async function revokeAllSessions(userId) {
  await Session.deleteMany({ user: userId });
}
