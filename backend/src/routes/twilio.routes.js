import { Router } from "express";
import { handleVoice, handleGather, handleStatus, handleInbound } from "../controllers/twilio.controller.js";
import { requireDb } from "../middleware/errorHandler.js";

// Public webhook endpoints Twilio calls directly (no cookie session — verified via Twilio's
// X-Twilio-Signature, see controllers/twilio.controller.js verifySignature()).
const router = Router();

router.post("/voice", requireDb, handleVoice);
router.post("/gather", requireDb, handleGather);
router.post("/status", requireDb, handleStatus);
router.post("/inbound", requireDb, handleInbound);

export default router;
