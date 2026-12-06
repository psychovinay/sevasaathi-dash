import mongoose from "mongoose";
import app from "./app.js";
import env from "./config/env.js";
import { connectDB } from "./config/db.js";
import { seedServiceCategories } from "./seed/seedServiceCategories.js";

// Start HTTP first so /api/health can report a database outage instead of the API being down.
const server = app.listen(env.port, "0.0.0.0", () => {
  console.log(`[server] SevaSaathi API listening on :${env.port} (${env.nodeEnv})`);
});

mongoose.connection.once("connected", () => {
  seedServiceCategories().catch((err) => console.error("[seed] failed:", err.message));
});
connectDB();

function shutdown(signal) {
  console.log(`[server] ${signal} received, shutting down`);
  server.close(async () => {
    await mongoose.disconnect().catch(() => {});
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 10_000).unref();
}
process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));
