// Create a login, or reset a password. Use this to replace the demo logins before going live.
//
//   node scripts/createAdmin.mjs <email> <password> [admin|owner] ["Full Name"]
//   node scripts/createAdmin.mjs --remove-demo        (deletes the two demo logins from the seed)
//
// It works on whatever database MONGO_URI points to (server/.env, or a value you set in the terminal).
import "dotenv/config";
import dns from "node:dns";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import User from "../models/User.js";

const DEMO_EMAILS = ["admin@northerntrails.pk", "owner@northerntrails.pk"];
// Rejected if the password CONTAINS any of these, so "admin123456" and "MyPassword1" are caught too
const WEAK_PARTS = ["admin123", "owner123", "password", "qwerty", "12345678", "11111111", "letmein", "northerntrails"];
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const stop = (message) => { console.error(`\n${message}\n`); process.exit(1); };

async function connect() {
  if (!process.env.MONGO_URI) stop("MONGO_URI is missing. Run this from the server folder, where .env is.");
  try {
    await mongoose.connect(process.env.MONGO_URI);
  } catch (err) {
    if (String(err.message).includes("querySrv")) {
      dns.setServers(["8.8.8.8", "1.1.1.1"]);
      await mongoose.connect(process.env.MONGO_URI);
    } else throw err;
  }
}

async function removeDemo() {
  const others = await User.countDocuments({ role: "admin", email: { $nin: DEMO_EMAILS } });
  if (others === 0) stop("Refusing to remove the demo logins: there is no other admin yet, and you would be locked out.\nCreate your own first:  node scripts/createAdmin.mjs you@example.com \"three random words here\" admin");
  const { deletedCount } = await User.deleteMany({ email: { $in: DEMO_EMAILS } });
  console.log(`\nRemoved ${deletedCount} demo login(s).\n`);
}

async function createOrReset([email, password, role = "admin", ...nameParts]) {
  if (!email || !password) stop('Usage:  node scripts/createAdmin.mjs <email> <password> [admin|owner] ["Full Name"]');
  if (!EMAIL_RE.test(email)) stop("That does not look like an email address.");
  if (password.length < 10) stop("Use a password of at least 10 characters. Several words together is easiest to remember.");
  if (WEAK_PARTS.some((w) => password.toLowerCase().includes(w))) stop("That password contains something very common or easy to guess (like admin123 or password). Choose another.");
  if (!["admin", "owner"].includes(role)) stop('Role must be "admin" or "owner".');

  const name = nameParts.join(" ").trim() || email.split("@")[0];
  const hash = bcrypt.hashSync(password, 10);
  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) {
    existing.password = hash;
    existing.role = role;
    if (nameParts.length) existing.name = name;
    await existing.save();
    console.log(`\nUpdated ${existing.email}: new password set, role ${role}.\n`);
  } else {
    await User.create({ businessId: "main", name, email: email.toLowerCase(), role, password: hash });
    console.log(`\nCreated ${email.toLowerCase()} as ${role}. You can log in now.\n`);
  }
}

const args = process.argv.slice(2);
await connect();
try {
  if (args[0] === "--remove-demo") await removeDemo();
  else await createOrReset(args);
} finally {
  await mongoose.disconnect();
}
