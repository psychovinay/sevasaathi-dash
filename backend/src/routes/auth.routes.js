import { Router } from "express";
import { registerCustomer, registerWorker, login, adminLogin, googleSession, me, logout } from "../controllers/auth.controller.js";
import { optionalAuth } from "../middleware/auth.js";
import { requireDb } from "../middleware/errorHandler.js";
import { validate } from "../middleware/validate.js";
import { registerCustomerSchema, registerWorkerSchema, loginSchema, googleSessionSchema } from "../validators/schemas.js";

const router = Router();
router.use(requireDb);

router.post("/register/customer", validate(registerCustomerSchema), registerCustomer);
router.post("/register/worker", validate(registerWorkerSchema), registerWorker);
router.post("/login", validate(loginSchema), login);
router.post("/admin/login", validate(loginSchema), adminLogin);
router.post("/google", validate(googleSessionSchema), googleSession);
router.get("/me", optionalAuth, me);
router.post("/logout", logout);

export default router;
