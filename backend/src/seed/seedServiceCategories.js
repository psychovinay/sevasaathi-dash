// Idempotent seed for service categories. Runs automatically on server start, and can be
// run standalone with `yarn seed` (connects, upserts, disconnects).
import mongoose from "mongoose";
import { fileURLToPath } from "node:url";
import ServiceCategory from "../models/ServiceCategory.js";
import { SERVICE_CATEGORIES } from "./serviceCategories.data.js";
import { connectDB } from "../config/db.js";

export async function seedServiceCategories() {
  const ops = SERVICE_CATEGORIES.map((c) => ({
    updateOne: { filter: { slug: c.slug }, update: { $setOnInsert: c }, upsert: true },
  }));
  const result = await ServiceCategory.bulkWrite(ops);
  console.log(`[seed] service categories: ${result.upsertedCount} inserted, ${SERVICE_CATEGORIES.length - result.upsertedCount} already present`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const ok = await connectDB();
  if (!ok) process.exit(1);
  await seedServiceCategories();
  await mongoose.disconnect();
}
