import mongoose from "mongoose";
import User from "../models/User.js";
import WorkerProfile from "../models/WorkerProfile.js";
import CallLog from "../models/CallLog.js";
import { AppError } from "../utils/AppError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { assertCategory, assertPhoneFree, hashPassword } from "./auth.controller.js";
import { revokeAllSessions } from "../services/session.service.js";
import { CHANNELS, VERIFICATION, ACTIVATION } from "../models/WorkerProfile.js";

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function assertObjectId(id) {
  if (!mongoose.isValidObjectId(id)) throw new AppError("Not found", 404);
}

// An inactive → active switch is only allowed for verified workers.
function assertActivationAllowed(verificationStatus, activationStatus) {
  if (activationStatus === "active" && verificationStatus !== "verified") {
    throw new AppError("Only verified workers can be activated", 422, [{ field: "activationStatus", message: "Verify the worker first" }]);
  }
}

// GET /api/admin/overview
export const overview = asyncHandler(async (_req, res) => {
  const [total, smartphone, basicPhone, pending, active, customers, activeCustomers, recentWorkers] = await Promise.all([
    WorkerProfile.countDocuments(),
    WorkerProfile.countDocuments({ channel: "smartphone" }),
    WorkerProfile.countDocuments({ channel: "basic_phone" }),
    WorkerProfile.countDocuments({ verificationStatus: "pending" }),
    WorkerProfile.countDocuments({ activationStatus: "active" }),
    User.countDocuments({ role: "customer" }),
    User.countDocuments({ role: "customer", isActive: true }),
    WorkerProfile.find().sort({ createdAt: -1 }).limit(5),
  ]);
  res.json({
    success: true,
    data: {
      workers: { total, smartphone, basicPhone, pendingVerification: pending, active },
      customers: { total: customers, active: activeCustomers },
      recentWorkers,
    },
  });
});

// GET /api/admin/workers?search&channel&verification&activation&page&limit
export const listWorkers = asyncHandler(async (req, res) => {
  const { search, page, limit } = req.validatedQuery;
  const filter = {};
  if (CHANNELS.includes(req.query.channel)) filter.channel = req.query.channel;
  if (VERIFICATION.includes(req.query.verification)) filter.verificationStatus = req.query.verification;
  if (ACTIVATION.includes(req.query.activation)) filter.activationStatus = req.query.activation;
  if (search) {
    const rx = new RegExp(escapeRegex(search), "i");
    filter.$or = [{ fullName: rx }, { phone: rx }, { "location.area": rx }, { skills: rx }];
  }
  const [items, total] = await Promise.all([
    WorkerProfile.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
    WorkerProfile.countDocuments(filter),
  ]);
  res.json({ success: true, data: { items, total, page, limit } });
});

// POST /api/admin/workers — admin-assisted registration (smartphone or basic phone).
export const createWorker = asyncHandler(async (req, res) => {
  const { channel, fullName, email, password, verificationStatus, activationStatus, ...profile } = req.body;
  assertActivationAllowed(verificationStatus, activationStatus);
  await assertPhoneFree(profile.phone);
  await assertCategory(profile.serviceCategory);

  let user = null;
  if (channel === "smartphone") {
    if (await User.exists({ email })) throw new AppError("An account with this email already exists", 409, [{ field: "email", message: "Email already registered" }]);
    user = await User.create({
      name: fullName, email, phone: profile.phone, role: "worker", authProviders: ["password"],
      passwordHash: await hashPassword(password), location: { area: profile.location.area },
    });
  }
  try {
    const worker = await WorkerProfile.create({
      ...profile,
      fullName,
      channel,
      user: user?._id ?? null,
      // Basic-phone workers are always IVR-enabled and never get an app login.
      ivrEnabled: channel === "basic_phone",
      verificationStatus,
      activationStatus,
      verifiedAt: verificationStatus === "verified" ? new Date() : null,
      registeredBy: "admin",
      registeredByAdmin: req.user._id,
    });
    res.status(201).json({ success: true, data: worker });
  } catch (err) {
    if (user) await User.deleteOne({ _id: user._id });
    throw err;
  }
});

// GET /api/admin/workers/:id
export const getWorker = asyncHandler(async (req, res) => {
  assertObjectId(req.params.id);
  const worker = await WorkerProfile.findById(req.params.id);
  if (!worker) throw new AppError("Worker not found", 404);
  const account = worker.user ? await User.findById(worker.user) : null;
  res.json({ success: true, data: { worker, account } });
});

// PATCH /api/admin/workers/:id/status — verification and activation.
export const updateWorkerStatus = asyncHandler(async (req, res) => {
  assertObjectId(req.params.id);
  const worker = await WorkerProfile.findById(req.params.id);
  if (!worker) throw new AppError("Worker not found", 404);
  const verificationStatus = req.body.verificationStatus ?? worker.verificationStatus;
  // Rejecting or un-verifying a worker always deactivates them.
  let activationStatus = req.body.activationStatus ?? worker.activationStatus;
  if (verificationStatus !== "verified" && !req.body.activationStatus) activationStatus = "inactive";
  assertActivationAllowed(verificationStatus, activationStatus);
  if (verificationStatus === "verified" && worker.verificationStatus !== "verified") worker.verifiedAt = new Date();
  worker.verificationStatus = verificationStatus;
  worker.activationStatus = activationStatus;
  await worker.save();
  res.json({ success: true, data: worker });
});

// GET /api/admin/customers?search&status&page&limit
export const listCustomers = asyncHandler(async (req, res) => {
  const { search, page, limit } = req.validatedQuery;
  const filter = { role: "customer" };
  if (req.query.status === "active") filter.isActive = true;
  if (req.query.status === "inactive") filter.isActive = false;
  if (search) {
    const rx = new RegExp(escapeRegex(search), "i");
    filter.$or = [{ name: rx }, { email: rx }, { phone: rx }, { "location.area": rx }];
  }
  const [items, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
    User.countDocuments(filter),
  ]);
  res.json({ success: true, data: { items, total, page, limit } });
});

// PATCH /api/admin/customers/:id/status — deactivating also signs the customer out everywhere.
export const updateCustomerStatus = asyncHandler(async (req, res) => {
  assertObjectId(req.params.id);
  const customer = await User.findOne({ _id: req.params.id, role: "customer" });
  if (!customer) throw new AppError("Customer not found", 404);
  customer.isActive = req.body.isActive;
  await customer.save();
  if (!customer.isActive) await revokeAllSessions(customer._id);
  res.json({ success: true, data: customer });
});

// GET /api/admin/calls?page&limit — Exotel IVR call log (outbound job-offer calls + inbound
// registration-assistance calls), newest first.
export const listCalls = asyncHandler(async (req, res) => {
  const { page, limit } = req.validatedQuery;
  const [items, total] = await Promise.all([
    CallLog.find().sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
    CallLog.countDocuments(),
  ]);
  res.json({ success: true, data: { items, total, page, limit } });
});
