import mongoose from "mongoose";

export const CHANNELS = ["smartphone", "basic_phone"];
export const LANGUAGES = ["Marathi", "Hindi", "English", "Gujarati", "Kannada", "Tamil", "Telugu", "Bengali"];
export const WEEK_DAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];
export const SHIFTS = ["morning", "afternoon", "evening", "full_day", "flexible"];
export const VERIFICATION = ["pending", "verified", "rejected"];
export const ACTIVATION = ["active", "inactive"];

// A worker's marketplace profile. Smartphone workers link to a User (they log in);
// basic-phone workers have `user: null`, `ivrEnabled: true` and are reached by IVR only.
// Mirrored on the frontend by `WorkerProfile` in frontend/src/types/api.ts.
const workerProfileSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    channel: { type: String, enum: CHANNELS, required: true },
    fullName: { type: String, required: true, trim: true, maxlength: 120 },
    phone: { type: String, required: true, trim: true },
    skills: { type: [String], default: [] },
    serviceCategory: { type: String, required: true, trim: true, lowercase: true }, // ServiceCategory.slug
    experienceYears: { type: Number, min: 0, max: 60, default: 0 },
    location: {
      area: { type: String, required: true, trim: true },
      city: { type: String, trim: true, default: "" },
      pincode: { type: String, trim: true, default: "" },
    },
    preferredLanguage: { type: String, enum: LANGUAGES, required: true },
    availability: {
      days: { type: [String], enum: WEEK_DAYS, default: [] },
      shift: { type: String, enum: SHIFTS, default: "flexible" },
    },
    ivrEnabled: { type: Boolean, default: false },
    isOnline: { type: Boolean, default: true },
    verificationStatus: { type: String, enum: VERIFICATION, default: "pending" },
    activationStatus: { type: String, enum: ACTIVATION, default: "inactive" },
    registeredBy: { type: String, enum: ["self", "admin"], required: true },
    registeredByAdmin: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    verifiedAt: { type: Date, default: null },
  },
  {
    timestamps: true,
    toJSON: {
      versionKey: false,
      transform: (_doc, ret) => {
        ret.id = ret._id.toString();
        delete ret._id;
        if (ret.user && typeof ret.user === "object" && ret.user._id) ret.user = ret.user._id.toString();
        else if (ret.user) ret.user = ret.user.toString();
        if (ret.registeredByAdmin) ret.registeredByAdmin = ret.registeredByAdmin.toString();
        return ret;
      },
    },
  },
);

workerProfileSchema.index({ phone: 1 }, { unique: true });
workerProfileSchema.index({ user: 1 }, { unique: true, partialFilterExpression: { user: { $type: "objectId" } } });
workerProfileSchema.index({ channel: 1, verificationStatus: 1, activationStatus: 1, createdAt: -1 });
workerProfileSchema.index({ serviceCategory: 1 });

export default mongoose.model("WorkerProfile", workerProfileSchema);
