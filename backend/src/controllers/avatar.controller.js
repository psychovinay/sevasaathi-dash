import crypto from "node:crypto";
import mongoose from "mongoose";
import User from "../models/User.js";
import { AppError } from "../utils/AppError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { putObject, getObject, isStorageConfigured } from "../services/storage.service.js";

const EXT_BY_MIME = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

// POST /api/auth/me/avatar — multipart field "avatar". Any signed-in role may use this.
export const uploadAvatar = asyncHandler(async (req, res) => {
  if (!req.file) throw new AppError("No image uploaded", 422);
  if (!isStorageConfigured()) throw new AppError("Photo uploads aren't available right now — object storage isn't configured.", 503);

  const ext = EXT_BY_MIME[req.file.mimetype] || "jpg";
  const path = `avatars/${req.user._id}/${crypto.randomUUID()}.${ext}`;
  const result = await putObject(path, req.file.buffer, req.file.mimetype);
  if (result.skipped) throw new AppError("Photo uploads aren't available right now — object storage isn't configured.", 503);

  req.user.avatarPath = result.path;
  // Cache-bust so every client re-fetches the new image instead of an old cached one.
  req.user.picture = `/api/users/${req.user._id}/avatar?v=${Date.now()}`;
  await req.user.save();
  res.json({ success: true, data: { picture: req.user.picture } });
});

// GET /api/users/:id/avatar — public (a worker's photo is shown to any customer browsing).
export const getAvatar = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw new AppError("No photo", 404);
  const user = await User.findById(req.params.id).select("avatarPath");
  if (!user?.avatarPath) throw new AppError("No photo", 404);
  const { data, contentType } = await getObject(user.avatarPath);
  res.set("Cache-Control", "public, max-age=3600");
  res.type(contentType).send(data);
});
