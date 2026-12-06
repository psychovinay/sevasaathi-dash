import mongoose from "mongoose";
import env from "../config/env.js";
import { AppError } from "../utils/AppError.js";
import { isDbConnected } from "../config/db.js";

// 404 for any /api route that no router matched.
export function notFound(req, _res, next) {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404));
}

// Guards database-backed routes: a clear 503 instead of a hanging request.
export function requireDb(_req, _res, next) {
  if (!isDbConnected()) return next(new AppError("Database is not connected", 503));
  next();
}

// Centralised error handler — every error leaves the API in the same JSON shape:
// { success: false, error: { message, status, details? } }
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, _req, res, _next) {
  let status = err.statusCode || 500;
  let message = err.message || "Internal server error";
  let details = err.details;

  if (err instanceof mongoose.Error.ValidationError) {
    status = 422;
    message = "Validation failed";
    details = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }));
  } else if (err instanceof mongoose.Error.CastError) {
    status = 400;
    message = `Invalid value for ${err.path}`;
  } else if (err.type === "entity.parse.failed") {
    status = 400;
    message = "Malformed JSON body";
  }

  if (status >= 500 && !(err instanceof AppError)) console.error("[error]", err);
  if (status >= 500 && env.nodeEnv === "production") message = "Internal server error";

  res.status(status).json({ success: false, error: { message, status, ...(details ? { details } : {}) } });
}
