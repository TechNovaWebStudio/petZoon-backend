/**
 * Seeds the default category list from the spec (Fish, Birds, Cats, Dogs, ...).
 * Safe to re-run — skips categories that already exist by name.
 * Usage: npm run seed:categories
 */
const mongoose = require("mongoose");
const connectDB = require("../config/db");
const { Category, User } = require("../models");
const logger = require("../config/logger");
const { ROLES } = require("../constants");

const DEFAULT_CATEGORIES = [
  "Fish",
  "Birds",
  "Cats",
  "Dogs",
  "Rabbit",
  "Aquarium Plants",
  "Accessories",
  "Foods",
  "Medicines",
  "Shrimp",
  "Snails",
];

async function seedCategories() {
  await connectDB();

  const superAdmin = await User.findOne({ role: ROLES.SUPER_ADMIN });
  if (!superAdmin) {
    logger.error("No Super Admin found. Run `npm run seed:superadmin` first.");
    process.exit(1);
  }

  for (const [index, name] of DEFAULT_CATEGORIES.entries()) {
    const existing = await Category.findOne({ name });
    if (existing) {
      logger.info(`Category "${name}" already exists. Skipping.`);
      continue;
    }
    await Category.create({ name, order: index, createdBy: superAdmin._id });
    logger.info(`Category "${name}" created.`);
  }

  await mongoose.disconnect();
}

seedCategories().catch((err) => {
  logger.error(`Category seed failed: ${err.message}`);
  process.exit(1);
});
