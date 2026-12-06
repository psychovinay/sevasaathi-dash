import multer from "multer";
import { AppError } from "../utils/AppError.js";

const ALLOWED = new Set(["image/jpeg", "image/png", "image/webp"]);

// Memory storage: small images only, straight into object storage — never written to disk.
export const avatarUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 3 * 1024 * 1024 }, // 3MB
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED.has(file.mimetype)) return cb(new AppError("Only JPEG, PNG or WEBP images are allowed", 422));
    cb(null, true);
  },
}).single("avatar");

// Normalises multer's own errors (e.g. file too large) into the app's { success:false, error } shape.
export function handleAvatarUpload(req, res, next) {
  avatarUpload(req, res, (err) => {
    if (!err) return next();
    if (err instanceof multer.MulterError) {
      return next(new AppError(err.code === "LIMIT_FILE_SIZE" ? "Image must be under 3MB" : err.message, 422));
    }
    next(err);
  });
}
