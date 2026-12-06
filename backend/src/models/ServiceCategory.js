import mongoose from "mongoose";

// A bookable service category (Plumbing, Electrical, ...). Mirrored on the frontend by
// the `ServiceCategory` interface in frontend/src/types/api.ts — keep both in sync.
const serviceCategorySchema = new mongoose.Schema(
  {
    slug: { type: String, required: true, unique: true, trim: true, lowercase: true },
    name: { type: String, required: true, trim: true },
    description: { type: String, default: "", trim: true },
    icon: { type: String, required: true, trim: true }, // lucide icon key, mapped on the frontend
    color: { type: String, default: "blue", enum: ["blue", "purple", "sky", "amber", "orange", "indigo", "green"] },
    sortOrder: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      versionKey: false,
      transform: (_doc, ret) => {
        ret.id = ret._id.toString();
        delete ret._id;
        return ret;
      },
    },
  },
);

serviceCategorySchema.index({ isActive: 1, sortOrder: 1 });

export default mongoose.model("ServiceCategory", serviceCategorySchema);
