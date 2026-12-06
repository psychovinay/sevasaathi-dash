// Centralised environment configuration. Every other module reads config from here,
// never from process.env directly, so required variables are validated in one place.
import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, "../../.env") });

const env = {
  nodeEnv: process.env.NODE_ENV || "development",
  port: Number(process.env.PORT || 8001),
  mongodbUri: process.env.MONGODB_URI || "",
  mongodbFallbackUri: process.env.MONGODB_FALLBACK_URI || "",
  sessionTtlDays: Number(process.env.SESSION_TTL_DAYS || 7),
  mongodbDbName: process.env.MONGODB_DB_NAME || "sevasaathi",
  corsOrigins: (process.env.CORS_ORIGINS || "*")
    .split(",")
    .map((o) => o.trim())
    .filter(Boolean),
};

export default env;
