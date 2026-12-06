import WorkerProfile from "../models/WorkerProfile.js";
import { AppError } from "../utils/AppError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { assertCategory, assertPhoneFree } from "./auth.controller.js";

// GET /api/workers/search?serviceCategory=&area= — public worker discovery for customers.
// Only verified + active workers are discoverable; basic-phone results carry a phone number
// to call directly, smartphone results are bookable through POST /api/bookings.
export const searchWorkers = asyncHandler(async (req, res) => {
  const filter = { verificationStatus: "verified", activationStatus: "active" };
  const { serviceCategory, area } = req.query;
  if (serviceCategory) filter.serviceCategory = String(serviceCategory).trim().toLowerCase();
  if (area) filter["location.area"] = new RegExp(String(area).trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
  const workers = await WorkerProfile.find(filter).sort({ channel: 1, experienceYears: -1 }).limit(50);
  res.json({ success: true, data: workers });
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
