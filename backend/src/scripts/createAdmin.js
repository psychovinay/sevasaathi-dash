// Creates or resets the SevaSaathi admin account. Run on the server only:
//   yarn create-admin --email admin@example.com --name "Admin Name"
// The password is read from the ADMIN_PASSWORD env var or prompted interactively (hidden),
// so it never lands in shell history or source code.
import mongoose from "mongoose";
import readline from "node:readline";
import { parseArgs } from "node:util";
import { connectDB } from "../config/db.js";
import User from "../models/User.js";
import { hashPassword } from "../controllers/auth.controller.js";

function promptHidden(question) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    rl._writeToOutput = (s) => rl.output.write(s.includes(question) ? s : "*");
    rl.question(question, (answer) => {
      rl.close();
      process.stdout.write("\n");
      resolve(answer);
    });
  });
}

const { values } = parseArgs({ options: { email: { type: "string" }, name: { type: "string", default: "SevaSaathi Admin" } } });
if (!values.email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(values.email)) {
  console.error("Usage: yarn create-admin --email admin@example.com [--name \"Admin Name\"]");
  process.exit(1);
}
const password = process.env.ADMIN_PASSWORD || (await promptHidden("Admin password (min 8 chars): "));
if (!password || password.length < 8) {
  console.error("Password must be at least 8 characters.");
  process.exit(1);
}

if (!(await connectDB())) process.exit(1);
const email = values.email.toLowerCase();
const existing = await User.findOne({ email });
if (existing && existing.role !== "admin") {
  console.error(`${email} already belongs to a ${existing.role} account; use a different email.`);
  await mongoose.disconnect();
  process.exit(1);
}
await User.updateOne(
  { email },
  {
    $set: { name: values.name, role: "admin", passwordHash: await hashPassword(password), isActive: true },
    $addToSet: { authProviders: "password" },
  },
  { upsert: true },
);
console.log(`${existing ? "Updated" : "Created"} admin account ${email}`);
await mongoose.disconnect();
