import mongoose from "mongoose";
import User from "../models/User.js";
import WorkerProfile from "../models/WorkerProfile.js";
import Booking, { BOOKING_STATUSES } from "../models/Booking.js";
import CallLog from "../models/CallLog.js";
import { AppError } from "../utils/AppError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { assertCategory, assertPhoneFree, hashPassword } from "./auth.controller.js";
import { serializeBooking } from "./booking.controller.js";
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

// GET /api/admin/bookings?status&page&limit — every booking on the platform, newest first.
export const listBookings = asyncHandler(async (req, res) => {
  const { page, limit } = req.validatedQuery;
  const filter = {};
  if (BOOKING_STATUSES.includes(req.query.status)) filter.status = req.query.status;
  const [items, total] = await Promise.all([
    Booking.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate("worker", "fullName phone serviceCategory channel location")
      .populate("customer", "name phone location")
      .lean(),
    Booking.countDocuments(filter),
  ]);
  res.json({ success: true, data: { items: items.map(serializeBooking), total, page, limit } });
});

// GET /api/admin/reports — booking status breakdown, a 14-day booking trend, IVR call success
// rate, and the top 5 workers by completed jobs.
export const getReports = asyncHandler(async (_req, res) => {
  const since = new Date();
  since.setHours(0, 0, 0, 0);
  since.setDate(since.getDate() - 13); // 14-day window including today

  const [statusAgg, trendAgg, callAgg, topWorkersAgg] = await Promise.all([
    Booking.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
    Booking.aggregate([
      { $match: { createdAt: { $gte: since } } },
      { $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } }, count: { $sum: 1 } } },
    ]),
    CallLog.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
    Booking.aggregate([
      { $match: { status: { $in: ["accepted", "completed"] } } },
      { $group: { _id: "$worker", totalBookings: { $sum: 1 }, completedCount: { $sum: { $cond: [{ $eq: ["$status", "completed"] }, 1, 0] } } } },
      { $sort: { completedCount: -1, totalBookings: -1 } },
      { $limit: 5 },
    ]),
  ]);

  const bookingsByStatus = Object.fromEntries(BOOKING_STATUSES.map((s) => [s, 0]));
  statusAgg.forEach((r) => {
    if (r._id in bookingsByStatus) bookingsByStatus[r._id] = r.count;
  });

  const trendMap = Object.fromEntries(trendAgg.map((r) => [r._id, r.count]));
  const bookingsTrend = [];
  for (let i = 0; i < 14; i++) {
    const d = new Date(since);
    d.setDate(since.getDate() + i);
    const key = d.toISOString().slice(0, 10);
    bookingsTrend.push({ date: key, count: trendMap[key] ?? 0 });
  }

  const callTotal = callAgg.reduce((sum, r) => sum + r.count, 0);
  const callCompleted = callAgg.find((r) => r._id === "completed")?.count ?? 0;
  const callFailed = callAgg.filter((r) => ["failed", "busy", "no-answer"].includes(r._id)).reduce((s, r) => s + r.count, 0);
  const callStats = {
    total: callTotal,
    completed: callCompleted,
    failed: callFailed,
    successRate: callTotal ? Math.round((callCompleted / callTotal) * 1000) / 10 : 0,
  };

  const workerIds = topWorkersAgg.map((r) => r._id).filter(Boolean);
  const workerDocs = await WorkerProfile.find({ _id: { $in: workerIds } }).select("fullName serviceCategory");
  const workerMap = Object.fromEntries(workerDocs.map((w) => [String(w._id), w]));
  const topWorkers = topWorkersAgg.map((r) => ({
    workerId: String(r._id),
    fullName: workerMap[String(r._id)]?.fullName ?? "Unknown",
    serviceCategory: workerMap[String(r._id)]?.serviceCategory ?? "",
    totalBookings: r.totalBookings,
    completedCount: r.completedCount,
  }));

  res.json({ success: true, data: { bookingsByStatus, bookingsTrend, callStats, topWorkers } });
});
