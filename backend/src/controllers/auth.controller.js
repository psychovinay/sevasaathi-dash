import bcrypt from "bcryptjs";
import User from "../models/User.js";
import WorkerProfile from "../models/WorkerProfile.js";
import ServiceCategory from "../models/ServiceCategory.js";
import { AppError } from "../utils/AppError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { startSession, endSession } from "../services/session.service.js";
import { fetchGoogleIdentity } from "../services/google.service.js";

const BCRYPT_ROUNDS = 12;
// Same cost as a real compare, so unknown emails and wrong passwords take equal time.
const DUMMY_HASH = bcrypt.hashSync("timing-equaliser", BCRYPT_ROUNDS);

export const hashPassword = (plain) => bcrypt.hash(plain, BCRYPT_ROUNDS);

export async function assertCategory(slug) {
  const exists = await ServiceCategory.exists({ slug, isActive: true });
  if (!exists) throw new AppError("Unknown service category", 422, [{ field: "serviceCategory", message: "Unknown service category" }]);
}

export async function assertPhoneFree(phone) {
  if (await WorkerProfile.exists({ phone })) {
    throw new AppError("A worker with this mobile number already exists", 409, [{ field: "phone", message: "Mobile number already registered" }]);
  }
}

async function assertEmailFree(email) {
  if (await User.exists({ email })) {
    throw new AppError("An account with this email already exists", 409, [{ field: "email", message: "Email already registered" }]);
  }
}

async function mePayload(user) {
  const workerProfile = user.role === "worker" ? await WorkerProfile.findOne({ user: user._id }) : null;
  return { user, workerProfile };
}

// POST /api/auth/register/customer
export const registerCustomer = asyncHandler(async (req, res) => {
  const { name, email, password, phone, area } = req.body;
  await assertEmailFree(email);
  const user = await User.create({
    name, email, phone: phone || "", role: "customer", authProviders: ["password"],
    passwordHash: await hashPassword(password), location: { area }, lastLoginAt: new Date(),
  });
  await startSession(res, req, user);
  res.status(201).json({ success: true, data: await mePayload(user) });
});

// POST /api/auth/register/worker — smartphone worker self-registration (pending verification).
export const registerWorker = asyncHandler(async (req, res) => {
  const { name, email, password, ...profile } = req.body;
  await assertEmailFree(email);
  await assertPhoneFree(profile.phone);
  await assertCategory(profile.serviceCategory);

  const user = await User.create({
    name, email, phone: profile.phone, role: "worker", authProviders: ["password"],
    passwordHash: await hashPassword(password), location: { area: profile.location.area }, lastLoginAt: new Date(),
  });
  try {
    await WorkerProfile.create({
      ...profile, user: user._id, fullName: name, channel: "smartphone", ivrEnabled: false,
      verificationStatus: "pending", activationStatus: "inactive", registeredBy: "self",
    });
  } catch (err) {
    await User.deleteOne({ _id: user._id }); // roll back the account created a moment ago
    throw err;
  }
  await startSession(res, req, user);
  res.status(201).json({ success: true, data: await mePayload(user) });
});

async function passwordLogin(req, res, allowedRoles, wrongPortalMessage) {
  const { email, password } = req.body;
  const user = await User.findOne({ email }).select("+passwordHash");
  const ok = await bcrypt.compare(password, user?.passwordHash || DUMMY_HASH);
  if (!user || !user.passwordHash || !ok) throw new AppError("Incorrect email or password", 401);
  if (!allowedRoles.includes(user.role)) throw new AppError(wrongPortalMessage, 403);
  if (!user.isActive) throw new AppError("This account has been deactivated. Contact SevaSaathi support.", 403);
  user.lastLoginAt = new Date();
  await user.save();
  await startSession(res, req, user);
  res.json({ success: true, data: await mePayload(user) });
}

// POST /api/auth/login — customers and smartphone workers only.
export const login = asyncHandler((req, res) => passwordLogin(req, res, ["customer", "worker"], "Admins must sign in on the admin login page"));

// POST /api/auth/admin/login — admins only.
export const adminLogin = asyncHandler((req, res) => passwordLogin(req, res, ["admin"], "This login is for SevaSaathi administrators only"));

// POST /api/auth/google — Emergent-managed Google sign-in for customers and smartphone workers.
export const googleSession = asyncHandler(async (req, res) => {
  const { session_id, role } = req.body;
  const identity = await fetchGoogleIdentity(session_id);
  let user = await User.findOne({ email: identity.email });
  if (user) {
    if (user.role === "admin") throw new AppError("Admins must sign in on the admin login page", 403);
    if (!user.isActive) throw new AppError("This account has been deactivated. Contact SevaSaathi support.", 403);
    if (!user.authProviders.includes("google")) user.authProviders.push("google");
    if (!user.picture) user.picture = identity.picture;
  } else {
    user = new User({ name: identity.name, email: identity.email, picture: identity.picture, role, authProviders: ["google"] });
  }
  user.lastLoginAt = new Date();
  await user.save();
  await startSession(res, req, user);
  res.json({ success: true, data: await mePayload(user) });
});

// GET /api/auth/me — { data: null } when not signed in.
export const me = asyncHandler(async (req, res) => {
  res.json({ success: true, data: req.user ? await mePayload(req.user) : null });
});

// PATCH /api/auth/me — the signed-in user edits their own name/phone/area.
export const updateMe = asyncHandler(async (req, res) => {
  const { name, phone, area } = req.body;
  if (name !== undefined) req.user.name = name;
  if (phone !== undefined) req.user.phone = phone;
  if (area !== undefined) req.user.location = { area };
  await req.user.save();
  res.json({ success: true, data: await mePayload(req.user) });
});

// PATCH /api/auth/me/password — requires the current password; Google-only accounts can't use this.
export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user._id).select("+passwordHash");
  if (!user.passwordHash) throw new AppError("This account signs in with Google and has no password to change", 400);
  const ok = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!ok) throw new AppError("Current password is incorrect", 401);
  user.passwordHash = await hashPassword(newPassword);
  if (!user.authProviders.includes("password")) user.authProviders.push("password");
  await user.save();
  res.json({ success: true, data: { ok: true } });
});

// POST /api/auth/logout
export const logout = asyncHandler(async (req, res) => {
  await endSession(req, res);
  res.json({ success: true, data: { loggedOut: true } });
});
