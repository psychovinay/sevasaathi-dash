import { Router } from "express";
import {
  overview, listWorkers, createWorker, getWorker, updateWorkerStatus, listCustomers, updateCustomerStatus, listCalls, listBookings, getReports,
} from "../controllers/admin.controller.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { requireDb } from "../middleware/errorHandler.js";
import { validate } from "../middleware/validate.js";
import { adminCreateWorkerSchema, workerStatusSchema, customerStatusSchema, listQuerySchema } from "../validators/schemas.js";

// Every admin route: database up, signed in, role admin.
const router = Router();
router.use(requireDb, requireAuth, requireRole("admin"));

router.get("/overview", overview);
router.get("/workers", validate(listQuerySchema, "query"), listWorkers);
router.post("/workers", validate(adminCreateWorkerSchema), createWorker);
router.get("/workers/:id", getWorker);
router.patch("/workers/:id/status", validate(workerStatusSchema), updateWorkerStatus);
router.get("/customers", validate(listQuerySchema, "query"), listCustomers);
router.patch("/customers/:id/status", validate(customerStatusSchema), updateCustomerStatus);
router.get("/calls", validate(listQuerySchema, "query"), listCalls);
router.get("/bookings", validate(listQuerySchema, "query"), listBookings);
router.get("/reports", getReports);

export default router;
