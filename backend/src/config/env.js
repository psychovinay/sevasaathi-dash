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
  // Primary target is MongoDB Atlas. This app's own var is MONGODB_URI, but the platform injects
  // the system key MONGO_URL (and DB_NAME) in production — accept either name so the deployed
  // app actually connects to the production Atlas database instead of silently falling back.
  mongodbUri: process.env.MONGODB_URI || process.env.MONGO_URL || "",
  mongodbFallbackUri: process.env.MONGODB_FALLBACK_URI || "",
  sessionTtlDays: Number(process.env.SESSION_TTL_DAYS || 7),
  mongodbDbName: process.env.MONGODB_DB_NAME || process.env.DB_NAME || "sevasaathi",
  corsOrigins: (process.env.CORS_ORIGINS || "*")
    .split(",")
    .map((o) => o.trim())
    .filter(Boolean),
  // Twilio IVR (outbound job-offer calls to basic-phone workers + inbound registration-assistance
  // calls). All optional: when unset, placeJobOfferCall() short-circuits with ivrStatus="not_configured"
  // instead of pretending a call went out. Never read by the frontend.
  twilio: {
    accountSid: process.env.TWILIO_ACCOUNT_SID || "",
    authToken: process.env.TWILIO_AUTH_TOKEN || "",
    fromNumber: process.env.TWILIO_PHONE_NUMBER || "",
    publicAppUrl: process.env.PUBLIC_APP_URL || process.env.APP_URL || "",
  },
};

export default env;
