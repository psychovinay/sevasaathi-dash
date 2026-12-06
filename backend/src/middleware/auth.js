import User from "../models/User.js";
import Session from "../models/Session.js";
import { AppError } from "../utils/AppError.js";
import { hashToken, readToken } from "../services/session.service.js";

// Resolves the session cookie (or Bearer token) to req.user. Every check is server-side:
// the session row must exist and be unexpired, and the user must still be active.
export async function requireAuth(req, _res, next) {
  try {
    const token = readToken(req);
    if (!token) throw new AppError("Not signed in", 401);
    const session = await Session.findOne({ tokenHash: hashToken(token) });
    if (!session || session.expiresAt < new Date()) throw new AppError("Session expired, please sign in again", 401);
    const user = await User.findById(session.user);
    if (!user) throw new AppError("Account not found", 401);
    if (!user.isActive) throw new AppError("This account has been deactivated", 403);
    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
}

// Role gate; always mounted after requireAuth.
export const requireRole = (...roles) => (req, _res, next) => {
  if (!req.user || !roles.includes(req.user.role)) return next(new AppError("You do not have access to this resource", 403));
  next();
};

// Like requireAuth but never rejects: req.user is set only for a valid, active session.
// Used by GET /api/auth/me so "not signed in" is a normal 200 { data: null } answer.
export async function optionalAuth(req, res, next) {
  requireAuth(req, res, (err) => {
    if (err && err.statusCode !== 401 && err.statusCode !== 403) return next(err);
    if (err) req.user = undefined;
    next();
  });
}
