import { z } from "zod";
import { LANGUAGES, WEEK_DAYS, SHIFTS, VERIFICATION, ACTIVATION } from "../models/WorkerProfile.js";

// Indian mobile: optional +91 / 0 prefix, then 10 digits starting 6-9. Normalised to +91XXXXXXXXXX.
const phone = z
  .string()
  .trim()
  .transform((v) => v.replace(/[\s-]/g, ""))
  .refine((v) => /^(\+91|0)?[6-9]\d{9}$/.test(v), "Enter a valid 10-digit Indian mobile number")
  .transform((v) => `+91${v.slice(-10)}`);

const email = z.string().trim().toLowerCase().email("Enter a valid email address");
const password = z.string().min(8, "Password must be at least 8 characters").max(128);
const name = z.string().trim().min(2, "Name is too short").max(120);

export const workerProfileFields = z.object({
  phone,
  skills: z.array(z.string().trim().min(1).max(40)).max(15).default([]),
  serviceCategory: z.string().trim().toLowerCase().min(1, "Choose a service category"),
  experienceYears: z.coerce.number().int().min(0).max(60),
  location: z.object({
    area: z.string().trim().min(2, "Enter the service area"),
    city: z.string().trim().max(80).optional().default(""),
    pincode: z
      .string()
      .trim()
      .refine((v) => v === "" || /^\d{6}$/.test(v), "Pincode must be 6 digits")
      .optional()
      .default(""),
  }),
  preferredLanguage: z.enum(LANGUAGES, { message: "Choose a preferred language" }),
  availability: z.object({
    days: z.array(z.enum(WEEK_DAYS)).min(1, "Select at least one available day"),
    shift: z.enum(SHIFTS, { message: "Choose working hours" }),
  }),
});

export const registerCustomerSchema = z.object({
  name,
  email,
  password,
  phone: phone.optional(),
  area: z.string().trim().max(80).optional().default(""),
});

export const registerWorkerSchema = workerProfileFields.extend({ name, email, password });

export const loginSchema = z.object({ email, password: z.string().min(1, "Enter your password") });

export const googleSessionSchema = z.object({
  session_id: z.string().min(1),
  role: z.enum(["customer", "worker"]).optional().default("customer"),
});

export const completeWorkerProfileSchema = workerProfileFields;

export const adminCreateWorkerSchema = z.discriminatedUnion("channel", [
  workerProfileFields.extend({
    channel: z.literal("basic_phone"),
    fullName: name,
    verificationStatus: z.enum(VERIFICATION).default("verified"),
    activationStatus: z.enum(ACTIVATION).default("active"),
  }),
  workerProfileFields.extend({
    channel: z.literal("smartphone"),
    fullName: name,
    email,
    password,
    verificationStatus: z.enum(VERIFICATION).default("verified"),
    activationStatus: z.enum(ACTIVATION).default("active"),
  }),
]);

export const workerStatusSchema = z
  .object({ verificationStatus: z.enum(VERIFICATION).optional(), activationStatus: z.enum(ACTIVATION).optional() })
  .refine((v) => v.verificationStatus || v.activationStatus, "Nothing to update");

export const customerStatusSchema = z.object({ isActive: z.boolean() });

export const createBookingSchema = z.object({
  workerId: z.string().trim().min(1, "Choose a worker"),
  serviceCategory: z.string().trim().toLowerCase().min(1, "Choose a service category"),
  area: z.string().trim().min(2, "Enter the service area"),
  notes: z.string().trim().max(500).optional().default(""),
  offeredPrice: z.coerce.number().min(0).max(1_000_000).optional(),
  scheduledDate: z.string().trim().min(1).optional(),
});

export const bookingWorkerStatusSchema = z.object({ status: z.enum(["accepted", "rejected", "completed"]) });

export const counterOfferSchema = z.object({
  price: z.coerce.number().min(0, "Enter a valid price").max(1_000_000),
  note: z.string().trim().max(300).optional().default(""),
});

export const respondToCounterSchema = z
  .object({
    action: z.enum(["accept", "reject", "counter"]),
    price: z.coerce.number().min(0).max(1_000_000).optional(),
    note: z.string().trim().max(300).optional().default(""),
  })
  .refine((v) => v.action !== "counter" || v.price !== undefined, { message: "Enter your counter price", path: ["price"] });

export const sendMessageSchema = z.object({ text: z.string().trim().min(1, "Type a message").max(1000) });

export const rateBookingSchema = z.object({
  rating: z.coerce.number().int().min(1, "Choose 1 to 5 stars").max(5, "Choose 1 to 5 stars"),
  comment: z.string().trim().max(300).optional().default(""),
});

export const listQuerySchema = z.object({
  search: z.string().trim().max(80).optional().default(""),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(20),
});

// PATCH /api/auth/me — a customer or smartphone worker editing their own account.
export const updateMeSchema = z.object({
  name: name.optional(),
  phone: phone.optional(),
  area: z.string().trim().max(80).optional(),
});

// PATCH /api/auth/me/password
export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Enter your current password"),
  newPassword: password,
});

// PATCH /api/workers/me/availability
export const updateAvailabilitySchema = z.object({ isOnline: z.boolean() });
// Phone/serviceCategory stay fixed after registration (identity + booking history depend on them).
export const updateWorkerProfileSchema = z.object({
  fullName: name.optional(),
  skills: z.array(z.string().trim().min(1).max(40)).max(15).optional(),
  experienceYears: z.coerce.number().int().min(0).max(60).optional(),
  location: z
    .object({
      area: z.string().trim().min(2, "Enter the service area"),
      city: z.string().trim().max(80).optional().default(""),
      pincode: z
        .string()
        .trim()
        .refine((v) => v === "" || /^\d{6}$/.test(v), "Pincode must be 6 digits")
        .optional()
        .default(""),
    })
    .optional(),
  preferredLanguage: z.enum(LANGUAGES).optional(),
  availability: z
    .object({
      days: z.array(z.enum(WEEK_DAYS)).min(1, "Select at least one available day"),
      shift: z.enum(SHIFTS, { message: "Choose working hours" }),
    })
    .optional(),
});
