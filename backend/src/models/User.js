import mongoose from "mongoose";

export const ROLES = ["customer", "worker", "admin"];

// An account that can sign in. Customers, smartphone workers and admins are Users;
// basic-phone workers are NOT (they have only a WorkerProfile and never log in).
// Mirrored on the frontend by `AuthUser` in frontend/src/types/api.ts.
const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    email: { type: String, trim: true, lowercase: true },
    phone: { type: String, trim: true, default: "" },
    passwordHash: { type: String, select: false },
    role: { type: String, enum: ROLES, required: true },
    authProviders: { type: [String], enum: ["password", "google"], default: [] },
    picture: { type: String, default: "" },
    avatarPath: { type: String, default: null }, // object-storage path; null until the user uploads one
    location: { area: { type: String, trim: true, default: "" } },
    isActive: { type: Boolean, default: true },
    lastLoginAt: { type: Date },
  },
  {
    timestamps: true,
    toJSON: {
      versionKey: false,
      transform: (_doc, ret) => {
        ret.id = ret._id.toString();
        delete ret._id;
        delete ret.passwordHash;
        delete ret.avatarPath;
        return ret;
      },
    },
  },
);

userSchema.index({ email: 1 }, { unique: true, partialFilterExpression: { email: { $type: "string" } } });
userSchema.index({ role: 1, createdAt: -1 });

export default mongoose.model("User", userSchema);
