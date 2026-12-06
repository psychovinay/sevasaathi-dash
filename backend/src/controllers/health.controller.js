import { dbStatus } from "../config/db.js";

// GET /api/health — liveness of the API plus the MongoDB connection state.
export function getHealth(_req, res) {
  const database = dbStatus();
  res.json({
    success: true,
    data: {
      status: database.state === "connected" ? "ok" : "degraded",
      service: "sevasaathi-api",
      version: "0.1.0",
      database,
      timestamp: new Date().toISOString(),
    },
  });
}
