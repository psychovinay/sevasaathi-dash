// Demo/sample dataset for showcasing the app: a handful of realistic customers and workers
// across every service category and both channels, plus a few bookings in different states
// (including a negotiation in progress) so the booking + negotiation UI has something to show.
// Idempotent — safe to run multiple times (skips anything that already exists by email/phone).
// Run standalone with: `node src/seed/seedDemoData.js` (or add an npm script).
import mongoose from "mongoose";
import { fileURLToPath } from "node:url";
import bcrypt from "bcryptjs";
import User from "../models/User.js";
import WorkerProfile from "../models/WorkerProfile.js";
import Booking from "../models/Booking.js";
import { connectDB } from "../config/db.js";

const DEMO_PASSWORD = "Demo@1234";
const BCRYPT_ROUNDS = 12;
const hashPassword = (plain) => bcrypt.hash(plain, BCRYPT_ROUNDS);

const CUSTOMERS = [
  { name: "Priya Sharma", email: "priya.sharma@example.com", phone: "+919900112233", area: "Kalyan West" },
  { name: "Rahul Deshmukh", email: "rahul.deshmukh@example.com", phone: "+919900112244", area: "Dombivli East" },
  { name: "Anita Joshi", email: "anita.joshi@example.com", phone: "+919900112255", area: "Thane West" },
];

const WORKERS = [
  {
    channel: "smartphone", fullName: "Suresh Patil", email: "suresh.patil.plumber@example.com", phone: "+919900221001",
    skills: ["pipe fitting", "leak repair", "bathroom fitting"], serviceCategory: "plumbing", experienceYears: 8,
    location: { area: "Kalyan East", city: "Kalyan", pincode: "421306" }, preferredLanguage: "Marathi",
    availability: { days: ["mon", "tue", "wed", "thu", "fri"], shift: "full_day" },
    verificationStatus: "verified", activationStatus: "active",
  },
  {
    channel: "smartphone", fullName: "Deepak Jadhav", email: "deepak.jadhav.plumber@example.com", phone: "+919900221002",
    skills: ["tap repair", "water tank cleaning"], serviceCategory: "plumbing", experienceYears: 4,
    location: { area: "Thane West", city: "Thane", pincode: "400601" }, preferredLanguage: "Hindi",
    availability: { days: ["mon", "wed", "fri", "sat"], shift: "morning" },
    verificationStatus: "verified", activationStatus: "active",
  },
  {
    channel: "smartphone", fullName: "Ramesh Yadav", email: "ramesh.yadav.electrician@example.com", phone: "+919900221003",
    skills: ["wiring", "fan installation", "switchboard repair"], serviceCategory: "electrical", experienceYears: 10,
    location: { area: "Dombivli East", city: "Dombivli", pincode: "421201" }, preferredLanguage: "Marathi",
    availability: { days: ["mon", "tue", "wed", "thu", "fri", "sat"], shift: "full_day" },
    verificationStatus: "verified", activationStatus: "active",
  },
  {
    channel: "basic_phone", fullName: "Imran Shaikh", phone: "+919900221004",
    skills: ["wiring", "inverter installation"], serviceCategory: "electrical", experienceYears: 2,
    location: { area: "Dombivli West", city: "Dombivli", pincode: "421202" }, preferredLanguage: "Hindi",
    availability: { days: ["tue", "thu", "sat"], shift: "afternoon" },
    verificationStatus: "pending", activationStatus: "inactive",
  },
  {
    channel: "smartphone", fullName: "Sunita Kamble", email: "sunita.kamble.maid@example.com", phone: "+919900221005",
    skills: ["house cleaning", "utensil washing", "cooking"], serviceCategory: "maid-services", experienceYears: 6,
    location: { area: "Thane West", city: "Thane", pincode: "400602" }, preferredLanguage: "Marathi",
    availability: { days: ["mon", "tue", "wed", "thu", "fri", "sat"], shift: "morning" },
    verificationStatus: "verified", activationStatus: "active",
  },
  {
    channel: "basic_phone", fullName: "Anjali Rane", phone: "+919900221006",
    skills: ["house cleaning", "elderly care"], serviceCategory: "maid-services", experienceYears: 5,
    location: { area: "Kalyan West", city: "Kalyan", pincode: "421301" }, preferredLanguage: "Marathi",
    availability: { days: ["mon", "wed", "fri"], shift: "morning" },
    verificationStatus: "verified", activationStatus: "inactive",
  },
  {
    channel: "basic_phone", fullName: "Meena More", phone: "+919900221007",
    skills: ["deep cleaning", "sofa cleaning", "bathroom cleaning"], serviceCategory: "cleaning", experienceYears: 3,
    location: { area: "Dombivli West", city: "Dombivli", pincode: "421202" }, preferredLanguage: "Hindi",
    availability: { days: ["tue", "thu", "sat", "sun"], shift: "flexible" },
    verificationStatus: "verified", activationStatus: "active",
  },
  {
    channel: "smartphone", fullName: "Lata Gaikwad", email: "lata.gaikwad.cleaning@example.com", phone: "+919900221008",
    skills: ["office cleaning", "deep cleaning"], serviceCategory: "cleaning", experienceYears: 1,
    location: { area: "Kalyan East", city: "Kalyan", pincode: "421306" }, preferredLanguage: "Marathi",
    availability: { days: ["mon", "tue", "wed"], shift: "evening" },
    verificationStatus: "pending", activationStatus: "inactive",
  },
  {
    channel: "basic_phone", fullName: "Vijay Pawar", phone: "+919900221009",
    skills: ["furniture repair", "modular carpentry", "door fitting"], serviceCategory: "carpentry", experienceYears: 12,
    location: { area: "Kalyan West", city: "Kalyan", pincode: "421301" }, preferredLanguage: "Marathi",
    availability: { days: ["mon", "tue", "wed", "thu", "fri", "sat"], shift: "full_day" },
    verificationStatus: "verified", activationStatus: "active",
  },
  {
    channel: "smartphone", fullName: "Ganesh Shinde", email: "ganesh.shinde.painter@example.com", phone: "+919900221010",
    skills: ["wall painting", "waterproofing", "texture painting"], serviceCategory: "painting", experienceYears: 7,
    location: { area: "Thane East", city: "Thane", pincode: "400603" }, preferredLanguage: "Marathi",
    availability: { days: ["mon", "wed", "fri", "sat", "sun"], shift: "full_day" },
    verificationStatus: "verified", activationStatus: "active",
  },
];

async function seedCustomers() {
  const created = [];
  for (const c of CUSTOMERS) {
    const existing = await User.findOne({ email: c.email });
    if (existing) {
      created.push(existing);
      continue;
    }
    const user = await User.create({
      name: c.name, email: c.email, phone: c.phone, role: "customer", authProviders: ["password"],
      passwordHash: await hashPassword(DEMO_PASSWORD), location: { area: c.area },
    });
    created.push(user);
  }
  return created;
}

async function seedWorkers() {
  const created = [];
  for (const w of WORKERS) {
    const existingByPhone = await WorkerProfile.findOne({ phone: w.phone });
    if (existingByPhone) {
      created.push(existingByPhone);
      continue;
    }
    let user = null;
    if (w.channel === "smartphone") {
      user = await User.findOne({ email: w.email });
      if (!user) {
        user = await User.create({
          name: w.fullName, email: w.email, phone: w.phone, role: "worker", authProviders: ["password"],
          passwordHash: await hashPassword(DEMO_PASSWORD), location: { area: w.location.area },
        });
      }
    }
    const profile = await WorkerProfile.create({
      user: user?._id ?? null,
      channel: w.channel,
      fullName: w.fullName,
      phone: w.phone,
      skills: w.skills,
      serviceCategory: w.serviceCategory,
      experienceYears: w.experienceYears,
      location: w.location,
      preferredLanguage: w.preferredLanguage,
      availability: w.availability,
      ivrEnabled: w.channel === "basic_phone",
      verificationStatus: w.verificationStatus,
      activationStatus: w.activationStatus,
      verifiedAt: w.verificationStatus === "verified" ? new Date() : null,
      registeredBy: "admin",
    });
    created.push(profile);
  }
  return created;
}

// A few bookings in different states so the booking + negotiation screens have real demo data.
async function seedBookings(customers, workers) {
  const byPhone = (phone) => workers.find((w) => w.phone === phone);
  const plumber = byPhone("+919900221001"); // Suresh Patil, smartphone, verified+active
  const electrician = byPhone("+919900221003"); // Ramesh Yadav, smartphone, verified+active
  const carpenter = byPhone("+919900221009"); // Vijay Pawar, basic_phone, verified+active
  const [priya, rahul] = customers;

  const demoBookings = [
    {
      customer: priya._id, worker: plumber._id, serviceCategory: "plumbing", area: priya.location.area,
      notes: "Kitchen tap is leaking, needs urgent fix", offeredPrice: 350, status: "pending", round: 1,
      lastOfferBy: "customer", negotiationHistory: [{ by: "customer", price: 350, note: "Kitchen tap is leaking, needs urgent fix" }],
    },
    {
      customer: rahul._id, worker: electrician._id, serviceCategory: "electrical", area: rahul.location.area,
      notes: "Need 2 new ceiling fans installed", offeredPrice: 400, status: "negotiating", round: 2,
      lastOfferBy: "worker",
      negotiationHistory: [
        { by: "customer", price: 400, note: "Need 2 new ceiling fans installed" },
        { by: "worker", price: 550, note: "Includes wiring check for both points" },
      ],
    },
    {
      customer: priya._id, worker: carpenter._id, serviceCategory: "carpentry", area: priya.location.area,
      notes: "Wardrobe door hinge repair", offeredPrice: 300, status: "accepted", round: 1,
      lastOfferBy: "customer", respondedAt: new Date(),
      negotiationHistory: [{ by: "customer", price: 300, note: "Wardrobe door hinge repair" }],
      ivrStatus: "not_configured",
    },
    {
      customer: rahul._id, worker: plumber._id, serviceCategory: "plumbing", area: rahul.location.area,
      notes: "Bathroom fitting replacement", offeredPrice: 600, status: "completed", round: 1,
      lastOfferBy: "customer", respondedAt: new Date(), completedAt: new Date(),
      negotiationHistory: [{ by: "customer", price: 600, note: "Bathroom fitting replacement" }],
    },
  ];

  let insertedCount = 0;
  for (const b of demoBookings) {
    const exists = await Booking.exists({ customer: b.customer, worker: b.worker, notes: b.notes });
    if (exists) continue;
    await Booking.create(b);
    insertedCount += 1;
  }
  return insertedCount;
}

export async function seedDemoData() {
  const customers = await seedCustomers();
  const workers = await seedWorkers();
  const bookingsInserted = await seedBookings(customers, workers);
  console.log(`[seed] demo customers: ${customers.length} present (password: ${DEMO_PASSWORD})`);
  console.log(`[seed] demo workers: ${workers.length} present across ${new Set(WORKERS.map((w) => w.serviceCategory)).size} categories`);
  console.log(`[seed] demo bookings: ${bookingsInserted} inserted`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const ok = await connectDB();
  if (!ok) process.exit(1);
  await seedDemoData();
  await mongoose.disconnect();
}
