// MongoDB connection via Mongoose. Primary target is MongoDB Atlas (MONGODB_URI). If Atlas
// cannot be reached or rejects the credentials, the API falls back to MONGODB_FALLBACK_URI
// (the in-workspace MongoDB) so the app keeps working, and /api/health reports which one is live.
// Connection strings are server-only — never sent to, or bundled into, the frontend.
import mongoose from "mongoose";
import env from "./env.js";

let activeTarget = null; // "primary" | "fallback" | null

mongoose.connection.on("connected", () => console.log(`[db] connected (${activeTarget ?? "?"}) db=${mongoose.connection.name}`));
mongoose.connection.on("disconnected", () => console.warn("[db] disconnected from MongoDB"));
mongoose.connection.on("error", (err) => console.error("[db] connection error:", err.message));

function optionsFor(uri) {
  return {
    dbName: env.mongodbDbName,
    // Atlas database users live in "admin". Set explicitly so a database path in the URI
    // (e.g. ".../User=Cluster0") is not mistaken for the auth database.
    ...(uri.startsWith("mongodb+srv://") && !/authSource=/i.test(uri) ? { authSource: "admin" } : {}),
    serverSelectionTimeoutMS: 10_000,
  };
}

async function tryConnect(uri, target) {
  activeTarget = target;
  try {
    await mongoose.connect(uri, optionsFor(uri));
    return true;
  } catch (err) {
    console.error(`[db] ${target} connection failed: ${err.message}`);
    activeTarget = null;
    await mongoose.disconnect().catch(() => {});
    return false;
  }
}

export async function connectDB() {
  if (env.mongodbUri && (await tryConnect(env.mongodbUri, "primary"))) return true;
  if (env.mongodbFallbackUri) {
    console.warn("[db] using fallback database (MONGODB_FALLBACK_URI)");
    if (await tryConnect(env.mongodbFallbackUri, "fallback")) return true;
  }
  console.error("[db] no database reachable; retrying in 15s");
  setTimeout(connectDB, 15_000);
  return false;
}

const STATES = ["disconnected", "connected", "connecting", "disconnecting"];

export function dbStatus() {
  const connected = mongoose.connection.readyState === 1;
  return {
    state: STATES[mongoose.connection.readyState] || "unknown",
    name: connected ? mongoose.connection.name : null,
    configured: Boolean(env.mongodbUri),
    target: connected ? (activeTarget === "primary" ? "atlas" : "local") : null,
  };
}

export function isDbConnected() {
  return mongoose.connection.readyState === 1;
}
