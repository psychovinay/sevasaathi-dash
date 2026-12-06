import WorkerProfile from "../models/WorkerProfile.js";
import { AppError } from "../utils/AppError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { assertCategory, assertPhoneFree } from "./auth.controller.js";

// GET /api/workers/me/profile — the signed-in smartphone worker's own profile.
export const getMyProfile = asyncHandler(async (req, res) => {
  const profile = await WorkerProfile.findOne({ user: req.user._id });
  if (!profile) throw new AppError("Worker profile not completed yet", 404);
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
