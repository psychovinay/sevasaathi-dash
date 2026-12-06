import { Router } from "express";
import { registerCustomer, registerWorker, login, adminLogin, googleSession, me, logout, updateMe, changePassword } from "../controllers/auth.controller.js";
import { uploadAvatar } from "../controllers/avatar.controller.js";
import { optionalAuth, requireAuth } from "../middleware/auth.js";
import { requireDb } from "../middleware/errorHandler.js";
import { validate } from "../middleware/validate.js";
import { handleAvatarUpload } from "../middleware/upload.js";
import { registerCustomerSchema, registerWorkerSchema, loginSchema, googleSessionSchema, updateMeSchema, changePasswordSchema } from "../validators/schemas.js";

const router = Router();
router.use(requireDb);

router.post("/register/customer", validate(registerCustomerSchema), registerCustomer);
router.post("/register/worker", validate(registerWorkerSchema), registerWorker);
router.post("/login", validate(loginSchema), login);
router.post("/admin/login", validate(loginSchema), adminLogin);
router.post("/google", validate(googleSessionSchema), googleSession);
router.get("/me", optionalAuth, me);
router.patch("/me", requireAuth, validate(updateMeSchema), updateMe);
router.patch("/me/password", requireAuth, validate(changePasswordSchema), changePassword);
router.post("/me/avatar", requireAuth, handleAvatarUpload, uploadAvatar);
router.post("/logout", logout);

export default router;
