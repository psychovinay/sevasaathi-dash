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
  // Exotel IVR (outbound job-offer calls to basic-phone workers + inbound registration-assistance
  // calls). All optional: when unset, placeJobOfferCall() short-circuits with ivrStatus="not_configured"
  // instead of pretending a call went out. Never read by the frontend.
  exotel: {
    apiKey: process.env.EXOTEL_API_KEY || "",
    apiToken: process.env.EXOTEL_API_TOKEN || "",
    accountSid: process.env.EXOTEL_ACCOUNT_SID || "",
    apiHost: process.env.EXOTEL_API_HOST || "api.exotel.com",
    exophone: process.env.EXOTEL_EXOPHONE || "",
    outboundAppId: process.env.EXOTEL_OUTBOUND_APP_ID || "",
    inboundAppId: process.env.EXOTEL_INBOUND_APP_ID || "",
    publicAppUrl: process.env.PUBLIC_APP_URL || "",
    webhookToken: process.env.EXOTEL_WEBHOOK_TOKEN || "",
  },
};

export default env;
