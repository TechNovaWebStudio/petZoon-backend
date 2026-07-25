/**
 * One-time / idempotent seed script for the Super Admin account.
 * There is NO public registration or login endpoint that can create a
 * super_admin — this script (or a direct DB insert) is the only way.
 *
 * Usage: npm run seed:superadmin
 */
const mongoose = require("mongoose");
const connectDB = require("../config/db");
const { User } = require("../models");
const env = require("../config/env");
const logger = require("../config/logger");
const { ROLES } = require("../constants");

async function seedSuperAdmin() {
  const { fullName, username, email, phone, password } = env.superAdmin;

  if (!fullName || !username || !email || !phone || !password) {
    logger.error(
      "Missing SUPER_ADMIN_* environment variables. Set them in .env before running this seed script."
    );
    process.exit(1);
  }

  await connectDB();

  const existing = await User.findOne({ $or: [{ email }, { username }, { role: ROLES.SUPER_ADMIN }] });
  if (existing) {
    logger.info(`Super Admin already exists (username: ${existing.username}). Skipping seed.`);
    await mongoose.disconnect();
    return;
  }

  const superAdmin = await User.create({
    fullName,
    username,
    email,
    phoneNumber: phone,
    password,
    country: "N/A",
    state: "N/A",
    district: "N/A",
    role: ROLES.SUPER_ADMIN,
    isEmailVerified: true,
    isPhoneVerified: true,
  });

  logger.info(`Super Admin created: ${superAdmin.username} (${superAdmin.email})`);
  await mongoose.disconnect();
}

seedSuperAdmin().catch((err) => {
  logger.error(`Super Admin seed failed: ${err.message}`);
  process.exit(1);
});
