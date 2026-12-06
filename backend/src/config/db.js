// MongoDB Atlas connection via Mongoose. The connection string comes only from the
// MONGODB_URI environment variable — it is never sent to, or bundled into, the frontend.
import mongoose from "mongoose";
import env from "./env.js";

const RETRY_MS = 10_000;

mongoose.connection.on("connected", () => console.log(`[db] connected to MongoDB (db: ${mongoose.connection.name})`));
mongoose.connection.on("disconnected", () => console.warn("[db] disconnected from MongoDB"));
mongoose.connection.on("error", (err) => console.error("[db] connection error:", err.message));

export async function connectDB() {
  if (!env.mongodbUri) {
    console.error("[db] MONGODB_URI is not set — the API will run but database routes return 503.");
    return false;
  }
  try {
    await mongoose.connect(env.mongodbUri, {
      dbName: env.mongodbDbName,
      serverSelectionTimeoutMS: 10_000,
    });
    return true;
  } catch (err) {
    console.error(`[db] initial connection failed (${err.message}); retrying in ${RETRY_MS / 1000}s`);
    setTimeout(connectDB, RETRY_MS);
    return false;
  }
}

const STATES = ["disconnected", "connected", "connecting", "disconnecting"];

export function dbStatus() {
  return {
    state: STATES[mongoose.connection.readyState] || "unknown",
    name: mongoose.connection.readyState === 1 ? mongoose.connection.name : null,
    configured: Boolean(env.mongodbUri),
  };
}

export function isDbConnected() {
  return mongoose.connection.readyState === 1;
}
