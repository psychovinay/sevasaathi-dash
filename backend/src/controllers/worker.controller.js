import WorkerProfile from "../models/WorkerProfile.js";
import Booking from "../models/Booking.js";
import { AppError } from "../utils/AppError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { assertCategory, assertPhoneFree } from "./auth.controller.js";

// Average rating + count per worker, computed from Booking documents that have been rated.
async function ratingStatsFor(workerIds) {
  const stats = await Booking.aggregate([
    { $match: { worker: { $in: workerIds }, rating: { $ne: null } } },
    { $group: { _id: "$worker", avg: { $avg: "$rating" }, count: { $sum: 1 } } },
  ]);
  return new Map(stats.map((s) => [s._id.toString(), { ratingAvg: Math.round(s.avg * 10) / 10, ratingCount: s.count }]));
}

function serializeWorker(doc, ratingStats) {
  const w = { ...doc };
  w.id = w._id.toString();
  delete w._id;
  delete w.__v;
  w.picture = w.user && typeof w.user === "object" ? w.user.picture || null : null;
  w.user = w.user ? (typeof w.user === "object" ? w.user._id.toString() : w.user.toString()) : null;
  const rs = ratingStats?.get(w.id);
  w.ratingAvg = rs?.ratingAvg ?? null;
  w.ratingCount = rs?.ratingCount ?? 0;
  return w;
}

// GET /api/workers/search?serviceCategory=&area= — public worker discovery for customers.
// Only verified + active workers are discoverable; basic-phone results carry a phone number
// to call directly, smartphone results are bookable through POST /api/bookings.
export const searchWorkers = asyncHandler(async (req, res) => {
  const filter = { verificationStatus: "verified", activationStatus: "active" };
  const { serviceCategory, area } = req.query;
  if (serviceCategory) filter.serviceCategory = String(serviceCategory).trim().toLowerCase();
  if (area) filter["location.area"] = new RegExp(String(area).trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
  const workers = await WorkerProfile.find(filter).sort({ channel: 1, experienceYears: -1 }).limit(50).populate("user", "picture").lean();
  const stats = await ratingStatsFor(workers.map((w) => w._id));
  res.json({ success: true, data: workers.map((w) => serializeWorker(w, stats)) });
});

// GET /api/workers/me/profile — the signed-in smartphone worker's own profile.
export const getMyProfile = asyncHandler(async (req, res) => {
  const profile = await WorkerProfile.findOne({ user: req.user._id });
  if (!profile) throw new AppError("Worker profile not completed yet", 404);
  res.json({ success: true, data: profile });
});

// PATCH /api/workers/me/profile — edits an already-completed profile. Phone and service
// category stay fixed (identity + existing bookings depend on them); everything else is editable.
export const updateMyProfile = asyncHandler(async (req, res) => {
  const profile = await WorkerProfile.findOne({ user: req.user._id });
  if (!profile) throw new AppError("Worker profile not completed yet", 404);
  const { fullName, skills, experienceYears, location, preferredLanguage, availability } = req.body;
  if (fullName !== undefined) profile.fullName = fullName;
  if (skills !== undefined) profile.skills = skills;
  if (experienceYears !== undefined) profile.experienceYears = experienceYears;
  if (location !== undefined) profile.location = location;
  if (preferredLanguage !== undefined) profile.preferredLanguage = preferredLanguage;
  if (availability !== undefined) profile.availability = availability;
  await profile.save();
  if (fullName !== undefined) {
    req.user.name = fullName;
    await req.user.save();
  }
  if (location !== undefined) {
    req.user.location = { area: location.area };
    await req.user.save();
  }
  res.json({ success: true, data: profile });
});

// GET /api/workers/me/earnings — computed from this worker's own completed bookings (no real
// payment processor is wired up yet; these are demo figures derived straight from booking data).
export const getMyEarnings = asyncHandler(async (req, res) => {
  const profile = await WorkerProfile.findOne({ user: req.user._id });
  if (!profile) throw new AppError("Worker profile not completed yet", 404);

  const completed = await Booking.find({ worker: profile._id, status: "completed" })
    .sort({ completedAt: -1 })
    .populate("customer", "name")
    .lean();

  const totalEarnings = completed.reduce((sum, b) => sum + (b.offeredPrice || 0), 0);
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const thisMonthEarnings = completed
    .filter((b) => b.completedAt && new Date(b.completedAt) >= monthStart)
    .reduce((sum, b) => sum + (b.offeredPrice || 0), 0);

  const recentPayouts = completed.slice(0, 10).map((b) => ({
    bookingId: b._id.toString(),
    serviceCategory: b.serviceCategory,
    customerName: b.customer?.name ?? "Customer",
    amount: b.offeredPrice || 0,
    completedAt: b.completedAt,
  }));

  res.json({ success: true, data: { totalEarnings, completedJobsCount: completed.length, thisMonthEarnings, recentPayouts } });
});

// PATCH /api/workers/me/availability — the quick online/offline toggle on the dashboard. The
// weekly days/shift schedule itself is edited on PATCH /me/profile.
export const updateMyAvailability = asyncHandler(async (req, res) => {
  const profile = await WorkerProfile.findOne({ user: req.user._id });
  if (!profile) throw new AppError("Worker profile not completed yet", 404);
  profile.isOnline = req.body.isOnline;
  await profile.save();
  res.json({ success: true, data: profile });
});

// POST /api/workers/me/profile — completes the profile for workers who signed up with Google.
export const completeMyProfile = asyncHandler(async (req, res) => {
  if (await WorkerProfile.exists({ user: req.user._id })) throw new AppError("Profile already completed", 409);
  await assertPhoneFree(req.body.phone);
  await assertCategory(req.body.serviceCategory);
  const profile = await WorkerProfile.create({
    ...req.body,
    user: req.user._id,
    fullName: req.user.name,
    channel: "smartphone",
    ivrEnabled: false,
    verificationStatus: "pending",
    activationStatus: "inactive",
    registeredBy: "self",
  });
  req.user.phone = req.body.phone;
  req.user.location = { area: req.body.location.area };
  await req.user.save();
  res.status(201).json({ success: true, data: profile });
});
